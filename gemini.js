import * as dotenv from "dotenv";
import express from "express";
import OpenAI from "openai";
import cors from "cors";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
import axios from "axios";
import moment from "moment";
import roles from "./roles.js";
import processData from "./whtProcess.js";
import _ from "lodash"
import { textMe } from "./utils.js";

const {
  GoogleGenerativeAI,
  Tools,
  HarmBlockThreshold,
  HarmCategory,
  FunctionDeclarationSchemaType,
} = require("@google/generative-ai");


dotenv.config();

const GEMINI_PRO_1 = "gemini-1.0-pro"; // "gemini-pro";
const GEMINI_PRO_15 = "gemini-1.5-pro-latest";

const safetySettings = [
  {
    category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
    threshold: HarmBlockThreshold.BLOCK_NONE,
    
  },
  {
    category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
    threshold: HarmBlockThreshold.BLOCK_NONE,
    
  },
  {
    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
    threshold: HarmBlockThreshold.BLOCK_NONE,
    
  },

  {
    category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
    threshold: HarmBlockThreshold.BLOCK_NONE,
    
  },



];
// Get the current year
const currentYear = moment().format("YYYY");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_KEY);
const model = genAI.getGenerativeModel({ model: GEMINI_PRO_1 });

const app = express();
app.use(cors());
app.use(express.json());

app.post("/rafine");

app.post("/notification", async (req, res) => {
  var res = await textMe(req.body.message);

  if (res == 200) {
    res.status(200).send({
      message: "gonderildi",
    });
  }
  res.status(400).send({
    message: "hata",
  });
});

app.post("/rent", async (req, res) => {
  try {
    const generationConfig = {
      temperature: 0.9,
      maxOutputTokens: 1000,
    };

    const history = [
      {
        role: "user",
        parts: [{ text: roles.ROLE_RENT }],
      },
      ...req.body.messages,
    ];

    const chat = model.startChat({
      generationConfig,
      history: history,
    });

    const result = await chat.sendMessage(req.body.user_message);
    const response = result.response;

    res.status(200).send({
      message: response.text(),
    });
  } catch (error) {
    console.error(error);
    res.status(500).send(error || "Something went wrong");
  }
});


app.post("/extract", async (req, res) => {
 
  const conv_data = {
    type: FunctionDeclarationSchemaType.STRING,
    description: `verilen konuşmadaki müşteri isteğinini ayıkla. bu değerler şunlar ola bilir=.
            tatil tarihleri ,müşteri bütçesi, kişi sayısı ,villa tipi ve özellikleri, müşteri notu ,
             müşterinin villa kiralam ile ilgili kriterlerinin özeti, ve müşteri iletişim bilgileri,
              müşterinin şikayet ettiği konu
            `,
  };

 
  const tools = [
    {
      functionDeclarations: [
        {
          name: "filter",
          description: `Bir villa kiralama firmasının websitesinde ziyaretçi ve asistan arasındaki konuşma sana sunulacak.  
          görevin bu konuşmadaki müşteri isteklerini, müşteri bilgilerini özetleme özetlemek `,
          parameters: {
            type: FunctionDeclarationSchemaType.OBJECT,
            properties: {
           
              conv_data: conv_data,
             
            },

            required: ["conv_data"],
          },
        },
      ],
    },
  ];

  const model = genAI.getGenerativeModel(
    { model: GEMINI_PRO_1, tools, safetySettings },
    { apiVersion: "v1beta" }
  );

  try {
    const generationConfig = {
      temperature: 0.2,
      maxOutputTokens: 500,
    };

    const history = [
      ...req.body.messages,
       { role: 'user',
         parts: [{ text: req.body.user_message} ]  }
     
    ];

    const chatt = history.map((i) => `${i.role} : ${i.parts.map((p) => p.text).join(" ")}`).join("\n");
   
    const result = await model.generateContent(chatt);
    
    const response = result.response.candidates[0].content.parts[0];

    res.status(200).send({
      message: response,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send(error || "Something went wrong");
  }
});

app.post("/frontal", async (req, res) => {
  const model_type = {
    type: FunctionDeclarationSchemaType.STRING,
    description: `Verilen konuşmadaki müşteri isteğinini , şu modellere göre analiz etmek .
            model_villa: Belirli bir villanın adını belirtip o villa  ile ilgili bilgi  almak istiyor, villanın fiyatını ve özelliklerini soruyor.
            model_rent: Villa kiralamak istiyor, tatil için villa arıyor, belirli özellik , tarih, koşul bilgisi vererek konaklama arıyor.
            model_bilgi: Villa kiralama koşulları veya genel işleyiş  ile ilgili bilgi istiyor.
            model_sikayet: Herhangi bir konuda şikayeti var.
            model_rezervasyon: belirli bir villayı kiralamak veya rezervasyon yaptırmak.
            model_diger: diğer herşey.`,
  };
  const model_val = {
    type: FunctionDeclarationSchemaType.STRING,
    description: ` verilen konuşmadaki müşteri isteğininin değerini model tipine göre belirle.
            model_villa => model_val =  "Villa adı ".
            model_rent => modal_val = tatil tarihleri ,müşteri bütçesi, kişi sayısı , müşteri notu, villa tipi ve özellikleri, müşteri notu , yani müşterinin villa kiralam ile ilgili kriterlerinin özeti, ve müşteri ieltişim bilgileri.
            model_sikayet => model_val =  müşterinin şikayet ettiği konu,
            `,
  };

  const user_sentiment = {
    type: FunctionDeclarationSchemaType.NUMBER,
    description: `Verilen konuşmadaki müşterinin duygu durumunu analiz et ve duygu durumuna göre 0-10 arasında bir sayı ver. 
            0: en öfkeli. 10:en sakin`,
  };

  const is_finished = {
    type: FunctionDeclarationSchemaType.BOOLEAN,
    description: `Konuşmanın sonlanıp sonlanmadığını veya müşterinin tüm isteklerinin yerine getirilip getirilmediğini belirle, sohbet sonlandıysa true devam ediyorsa false döndür`,
  };
  const tools = [
    {
      functionDeclarations: [
        {
          name: "filter",
          description: roles.ROLE_FLOP,
          parameters: {
            type: FunctionDeclarationSchemaType.OBJECT,
            properties: {
              model_type: model_type,
              model_val: model_val,
              user_sentiment: user_sentiment,
              is_finished: is_finished,
            },

            required: ["model_type", "model_val", "user_sentiment", "is_finished"],
          },
        },
      ],
    },
  ];

  const generationConfig = {
      temperature: 0.1,
      maxOutputTokens: 1500,
      };

  const model = genAI.getGenerativeModel(
    { model: GEMINI_PRO_1, tools, generationConfig, safetySettings},
    { apiVersion: "v1beta" }
  );

  try {
    

    const history = [
      
      ...req.body.messages,
       { role: 'user',
         parts: [{ text: req.body.user_message} ]  }
     
    ];

    const chatt = history.slice(-25).map((i) => `${i.role} : ${i.parts.map((p) => p.text).join(" ")}`)
      .join("\n");
    const prompt = chatt;
    const hist = history.slice(2);
    console.log("---->>>", chatt);

    //   const chat = model.startChat({
    //     generationConfig,
    //     history: hist
    //   });
    //  const result = await chat.sendMessage(req.body.user_message);
    const result = await model.generateContent(chatt);
    console.log(result.response);
    const response = result.response.candidates[0].content.parts[0];

    res.status(200).send({
      message: response,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send(error || "Something went wrong");
  }
});
app.post("/frontal2", async (req, res) => {
            const model_type = {
              type: FunctionDeclarationSchemaType.STRING,
              description: `Verilen konuşmadaki müşteri isteğinini , şu modellere göre analiz etmek .
                      model_villa: Belirli bir villanın adını belirtip o villa  ile ilgili bilgi  almak istiyor, villanın fiyatını ve özelliklerini soruyor.
                      model_rent: Villa kiralamak istiyor, tatil için villa arıyor, belirli özellik , tarih, koşul bilgisi vererek konaklama arıyor.
                      model_bilgi: Villa kiralama koşulları veya genel işleyiş  ile ilgili bilgi istiyor.
                      model_sikayet: Herhangi bir konuda şikayeti var.
                      model_rezervasyon: belirli bir villayı kiralamak veya rezervasyon yaptırmak.
                      model_diger: diğer herşey.`,
            };
            const model_val = {
              type: FunctionDeclarationSchemaType.STRING,
              description: ` verilen konuşmadaki müşteri isteğininin değerini model tipine göre belirle.
                      model_villa => model_val =  "Villa adı ".
                      model_rent => modal_val = tatil tarihleri ,müşteri bütçesi, kişi sayısı , müşteri notu, villa tipi ve özellikleri, müşteri notu , yani müşterinin villa kiralam ile ilgili kriterlerinin özeti, ve müşteri ieltişim bilgileri.
                      model_sikayet => model_val =  müşterinin şikayet ettiği konu,
                      `,
            };

            const user_sentiment = {
              type: FunctionDeclarationSchemaType.NUMBER,
              description: `Verilen konuşmadaki müşterinin duygu durumunu analiz et ve duygu durumuna göre 0-10 arasında bir sayı ver. 
                      0: en öfkeli. 10:en sakin`,
            };

            const is_finished = {
              type: FunctionDeclarationSchemaType.BOOLEAN,
              description: `Sonbetin sonlanıp sonlanmadığını veya müşterinin tüm isteklerinin yerine getirilip getirilmediğini belirle, sohbet sonlandıysa true devam ediyorsa false döndür`,
            };
            const tools = [
              {
                functionDeclarations: [
                  {
                    name: "filter",
                    description: roles.ROLE_FLOP,
                    parameters: {
                      type: FunctionDeclarationSchemaType.OBJECT,
                      properties: {
                        model_type: model_type,
                        model_val: model_val,
                        user_sentiment: user_sentiment,
                        is_finished: is_finished,
                      },

                      required: ["model_type", "model_val", "user_sentiment", "is_finished"],
                    },
                  },
                ],
              },
            ];


  const model = genAI.getGenerativeModel(
    { model: GEMINI_PRO_1, tools },
    { apiVersion: "v1beta" }
  );

  try {
    const generationConfig = {
      temperature: 0.4,
      maxOutputTokens: 1500,
    };

    const history = [
      {
        role: "user",
        parts: [{ text:roles.ROLE_FLOP }],
      },
      ...req.body.messages,
    
    ];

   
    const hist = history.slice(2);

    const chat = model.startChat({
      generationConfig,
      history: hist,
    });
    const result = await chat.sendMessage(req.body.user_message);
    
    console.log(result.response.candidates[0].content.parts[0]);
    const response = result.response.candidates[0].content.parts[0];

    res.status(200).send({
      message: response,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send(error || "Something went wrong");
  }
});
app.post("/filter", async (req, res) => {
  try {
    const generationConfig = {
      temperature: 0.1,
      maxOutputTokens: 600,
    };

    const history = [
      {
        role: "user",
        parts: [{ text: roles.ROLE_FILTER }],
      },
      ...req.body.messages,
    ];

    const chat = model.startChat({
      generationConfig,
      history: history,
    });

    const result = await chat.sendMessage(req.body.user_message);
    const response = result.response;

    res.status(200).send({
      message: response.text(),
    });
  } catch (error) {
    console.error(error);
    res.status(500).send(error || "Something went wrong");
  }
});

app.post("/main", async (req, res) => {
  try {
    const generationConfig = {
      temperature: 0.8,

      maxOutputTokens: 1000,
    };

    const history = [
      {
        role: "user",
        parts: [{ text: roles.ROLE_MAIN }],
      },
      ...req.body.messages,
    ];
    

    console.log('main chat', history)
    const chat = model.startChat({
      generationConfig,

      history: history,
    });

    const result = await chat.sendMessage(req.body.user_message);
    const response = result.response;

    res.status(200).send({
      message: response.text(),
    });
  } catch (error) {
    console.error(error);
    res.status(500).send(error || "Something went wrong");
  }
});
app.post("/villa", async (req, res) => {
  try {
    const generationConfig = {
      temperature: 0.9,
      maxOutputTokens: 1000,
    };

    const history = [
      {
        role: "user",
        parts: [{ text: roles.ROLE_VILLA + JSON.stringify(req.body.vil_data) }],
      },
      ...req.body.messages,
    ];

    
    const prompt = roles.ROLE_VILLA + JSON.stringify(req.body.vil_data)  + ' soru:'+req.body.user_message

    const chat = model.startChat({
      generationConfig,
      history: history,
    });

     console.log('villa -> ',prompt)

    // const result = await chat.sendMessage(req.body.user_message);
    const result = await model.generateContent(prompt);
    const response = result.response;

    res.status(200).send({
      message: response.text(),
    });
  } catch (error) {
    console.error(error);
    res.status(500).send(error || "Something went wrong");
  }
});
app.post("/whp", async (req, res) => {
  try {
    const response = await processData(req.body);

    res.status(200).send({
      message: response,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send(error || "Something went wrong");
  }
});

app.post("/whp-stream", async (req, res) => {
  console.log(req.body.data.message._data);
  console.log(req.body.data.message.id);
  console.log(req.body.data.message.body);
});

app.get("/", async (req, res) => {
  res.status(200).send({
    message: "ai server",
  });
});

app.listen(5009, () =>
  console.log("AI server started on http://localhost:5009")
);


// {
//   "data": {
//     "status": "success",
//     "instanceId": "8534",
//     "data": {
//       "chatId": {
//         "server": "g.us",
//         "user": "905322752407-1558345120",
//         "_serialized": "905322752407-1558345120@g.us"
//       },
//       "subject": "Villa Gala -Devran-Voge",
//       "description": "Villa Gala 2024 fiyat listesi\n\n1 ocak  29 şubat : 28 bin tl \n1 mart  6 nisan   :30 bin tl\n7 nisan 14 nisan  :45 bin tl\n15 nisan 30 nisan :35 bin tl\n1 mayıs 15 mayıs  :40 bin tl\n16 mayıs 31 mayıs : 45 bin tl\n1 haziran 15 haziran : 55 bin tl\n16 haziran 15 eylül : 70 bin tl\n16 eylül  30 eylül : 55 bin tl\n1 ekim 15 ekim : 50 bin tl\n16 ekim 31 ekim : 40 bin tl\n1 kasım 31 aralık : 35 bin tl\n\nÖn ödeme olarak %20 alınacak geri kalan tutar girişte nakit olarak müşteriden alınacak\n\nMiminum konaklama süresi 4 gece\n4 gece altı temizlik ücreti 1500 tl\nKapalı havuz 1 ocak 1 mayıs tarihlerinde ısıtma fiyatlara dahildir\nDiğer tarihlerde ısıtma istenirse gecelik 1000 tl nakit olarak girişte alınır \nFiyatlara komisyon dahildir\nHasar depozitosu 3000 tl\nVilla gala\nİslamlar mah akbel mevki 480/3\nEngin Gedikoğlu \n23026256398\n05346410253\nEngin gedikoğlu ziraat bankası\nTR95 0001 0019 5056 4933 8750 01\nengin_gedikoglu_07@hotmail.com\n\nVillamiz 4 kişi kapasiteli\nMarket 1 km mesafede\nDeniz 6 km mesafede\nRestaurant 1 km mesafede\n\nhttps://drive.google.com/drive/folders/1-5u28BHWKiZNW0xBckrsgyUDfxMn5T7p",
//       "participants": [
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905422424488",
//             "_serialized": "905422424488@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905339667217",
//             "_serialized": "905339667217@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905325037368",
//             "_serialized": "905325037368@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905331612788",
//             "_serialized": "905331612788@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905444486006",
//             "_serialized": "905444486006@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905336510407",
//             "_serialized": "905336510407@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905393414306",
//             "_serialized": "905393414306@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905320612344",
//             "_serialized": "905320612344@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905418451413",
//             "_serialized": "905418451413@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905346410253",
//             "_serialized": "905346410253@c.us"
//           },
//           "isAdmin": true,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905447747373",
//             "_serialized": "905447747373@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905308661402",
//             "_serialized": "905308661402@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905537172283",
//             "_serialized": "905537172283@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905469131147",
//             "_serialized": "905469131147@c.us"
//           },
//           "isAdmin": true,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905323594008",
//             "_serialized": "905323594008@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905335950748",
//             "_serialized": "905335950748@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905336853747",
//             "_serialized": "905336853747@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905452112059",
//             "_serialized": "905452112059@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905327369383",
//             "_serialized": "905327369383@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905421090807",
//             "_serialized": "905421090807@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905374555007",
//             "_serialized": "905374555007@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905324255895",
//             "_serialized": "905324255895@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905462885575",
//             "_serialized": "905462885575@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905324310748",
//             "_serialized": "905324310748@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905418923323",
//             "_serialized": "905418923323@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905436124151",
//             "_serialized": "905436124151@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905458089090",
//             "_serialized": "905458089090@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905521511100",
//             "_serialized": "905521511100@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905455617795",
//             "_serialized": "905455617795@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905456845526",
//             "_serialized": "905456845526@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905414264201",
//             "_serialized": "905414264201@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905324138807",
//             "_serialized": "905324138807@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905337834009",
//             "_serialized": "905337834009@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905327409919",
//             "_serialized": "905327409919@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905526381772",
//             "_serialized": "905526381772@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905539062997",
//             "_serialized": "905539062997@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905312488993",
//             "_serialized": "905312488993@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905331406477",
//             "_serialized": "905331406477@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905468089090",
//             "_serialized": "905468089090@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905075715414",
//             "_serialized": "905075715414@c.us"
//           },
//           "isAdmin": true,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905528052812",
//             "_serialized": "905528052812@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905448448385",
//             "_serialized": "905448448385@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905320690848",
//             "_serialized": "905320690848@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905326656447",
//             "_serialized": "905326656447@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "902426060006",
//             "_serialized": "902426060006@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905321745868",
//             "_serialized": "905321745868@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905323593008",
//             "_serialized": "905323593008@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905339496777",
//             "_serialized": "905339496777@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905078453273",
//             "_serialized": "905078453273@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905326691844",
//             "_serialized": "905326691844@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905551717252",
//             "_serialized": "905551717252@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905326297677",
//             "_serialized": "905326297677@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905336681000",
//             "_serialized": "905336681000@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905378143929",
//             "_serialized": "905378143929@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905331557423",
//             "_serialized": "905331557423@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905336600032",
//             "_serialized": "905336600032@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905325040345",
//             "_serialized": "905325040345@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905433084040",
//             "_serialized": "905433084040@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905322501922",
//             "_serialized": "905322501922@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905334203747",
//             "_serialized": "905334203747@c.us"
//           },
//           "isAdmin": true,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905424200290",
//             "_serialized": "905424200290@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905337088253",
//             "_serialized": "905337088253@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905414986232",
//             "_serialized": "905414986232@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905325956868",
//             "_serialized": "905325956868@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905443150702",
//             "_serialized": "905443150702@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905321321633",
//             "_serialized": "905321321633@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905339301466",
//             "_serialized": "905339301466@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905422353435",
//             "_serialized": "905422353435@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905069223783",
//             "_serialized": "905069223783@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905304251800",
//             "_serialized": "905304251800@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905307491659",
//             "_serialized": "905307491659@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905308169857",
//             "_serialized": "905308169857@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905317087002",
//             "_serialized": "905317087002@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905317823736",
//             "_serialized": "905317823736@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905319800762",
//             "_serialized": "905319800762@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905321396891",
//             "_serialized": "905321396891@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905321396897",
//             "_serialized": "905321396897@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905323902373",
//             "_serialized": "905323902373@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905324052048",
//             "_serialized": "905324052048@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905324799007",
//             "_serialized": "905324799007@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905324900555",
//             "_serialized": "905324900555@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905325852030",
//             "_serialized": "905325852030@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905331515067",
//             "_serialized": "905331515067@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905332795707",
//             "_serialized": "905332795707@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905333244884",
//             "_serialized": "905333244884@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905335822429",
//             "_serialized": "905335822429@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905337927696",
//             "_serialized": "905337927696@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905342653317",
//             "_serialized": "905342653317@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905342756742",
//             "_serialized": "905342756742@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905352584316",
//             "_serialized": "905352584316@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905359373153",
//             "_serialized": "905359373153@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905362172724",
//             "_serialized": "905362172724@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905369944680",
//             "_serialized": "905369944680@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905382981212",
//             "_serialized": "905382981212@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905386575020",
//             "_serialized": "905386575020@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905415252219",
//             "_serialized": "905415252219@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905421000807",
//             "_serialized": "905421000807@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905421030757",
//             "_serialized": "905421030757@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905422093707",
//             "_serialized": "905422093707@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905423678709",
//             "_serialized": "905423678709@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905423741442",
//             "_serialized": "905423741442@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905432198653",
//             "_serialized": "905432198653@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905438361610",
//             "_serialized": "905438361610@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905446255604",
//             "_serialized": "905446255604@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905452049492",
//             "_serialized": "905452049492@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905452300723",
//             "_serialized": "905452300723@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905458694848",
//             "_serialized": "905458694848@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905462420007",
//             "_serialized": "905462420007@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905529373065",
//             "_serialized": "905529373065@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905539202720",
//             "_serialized": "905539202720@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905541300150",
//             "_serialized": "905541300150@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905548257478",
//             "_serialized": "905548257478@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905548275336",
//             "_serialized": "905548275336@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         }
//       ],
//       "createdAt": "2019-05-20T09:38:40.000Z",
//       "inviteCode": null,
//       "inviteCodeLink": null,
//       "createdAtTimestamp": 1713249037
//     }
//   },
//   "links": {
//     "self": "https://waapi.app/api/v1/instances/8534/client/action/get-group-info"
//   },
//   "status": "success"
// }

// {
//   "data": {
//     "status": "success",
//     "instanceId": "8534",
//     "data": {
//       "chatId": {
//         "server": "g.us",
//         "user": "120363283154814097",
//         "_serialized": "120363283154814097@g.us"
//       },
//       "owner": {
//         "server": "c.us",
//         "user": "905068807577",
//         "_serialized": "905068807577@c.us"
//       },
//       "subject": "Villa Test  -20%",
//       "participants": [
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905379996766",
//             "_serialized": "905379996766@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905068807577",
//             "_serialized": "905068807577@c.us"
//           },
//           "isAdmin": true,
//           "isSuperAdmin": false
//         },
//         {
//           "id": {
//             "server": "c.us",
//             "user": "905337834009",
//             "_serialized": "905337834009@c.us"
//           },
//           "isAdmin": false,
//           "isSuperAdmin": false
//         }
//       ],
//       "createdAt": "2024-04-14T16:55:59.000Z",
//       "inviteCode": null,
//       "inviteCodeLink": null,
//       "createdAtTimestamp": 1713248954
//     }
//   },
//   "links": {
//     "self": "https://waapi.app/api/v1/instances/8534/client/action/get-group-info"
//   },
//   "status": "success"
// }