import * as dotenv from 'dotenv'
import  express  from 'express'
import OpenAI from 'openai';
import cors from 'cors'
//const axios = require('axios');
import axios  from 'axios';
import moment  from 'moment';
import roles from './roles.js'
dotenv.config()
const openAi = new OpenAI({
    apiKey: process.env.GPT_KEY,
  }
)

import { sendMessage } from './whpApi.js';
// import { handleMesage, mTest } from './gptWhatsapp.js';

// Get the current year
const currentYear = moment().format('YYYY');


const app = express()  
app.use(express.json({limit: '10mb'}));



app.use(cors())
app.use(express.json())

app.get('/', async  (req, res) => {
    res.status(200).send({
        message:'gpt server'
    }) 
})


app.get('/test', async  (req, res) => {
  res.status(200).send({
      message:'test'
  }) 
})



//middleware

// app.use((req, res, next) => {
//   console.log(req.headers.host)
//   if(process.env.DEV ===1) {
//     next();
//   }

//   if(req.headers.origin.includes(process.env.WEBSITE) === false) {
//     res.status(500).send('yassak gardaşım yasak');
//   } else {
//     next(); 
//   }

// });


app.post("/report",  (req, res) => {
  

   //console.log(req.body.message)

   sendMessage(req.body.message);

  res.status(200).send({
    message:req.body.message,
  });
  

});


app.post('/frontal2', async (req, res) => {
  try {
    const role = roles.ROLE_FLOP
    const messages = [  ...req.body.messages].filter(i => { return i.role =="user" });
    // console.log('filter message',messages)
  
  const model_type = { 
      type: "string",
      description: `Verilen konuşmadaki müşteri isteğininin ait olduğu modal . şunlardan biri ola bilir=
              model_villa: Belirli bir villanın adını belirtip o villa  ile ilgili bilgi  almak istiyor, villanın fiyatını ve özelliklerini soruyor.
              model_rent: Villa kiralamak istiyor, tatil için villa arıyor, belirli özellik , tarih, koşul bilgisi vererek konaklama arıyor.
              model_bilgi: Villa kiralama koşulları veya genel işleyiş  ile ilgili bilgi istiyor.
              model_sikayet: Herhangi bir konuda şikayeti var.
              model_rezervasyon: belirli bir villayı kiralamak veya rezervasyon yaptırmak.
              model_diger: diğer herşey
              Eğer bir villayı incelerken başka viilla soruyor ise: model_rent`,
    };
    const model_val = {
      type: "string",
      description: ` verilen konuşmadaki müşteri isteğininin değerini model tipine göre belirle.
              model_villa => model_val =  villa adı , villa xx için değer "Villa xx" .
              model_rent => modal_val = tatil tarihleri ,müşteri bütçesi, kişi sayısı , müşteri notu, villa tipi ve özellikleri, müşteri notu , yani müşterinin villa kiralama ile ilgili kriterlerinin özeti, ve müşteri iletişim  bilgileri.
              diğer modeller için model değeri  olarak özet bilgi vermen yeterli.
              
              `,
    };
  
    const user_sentiment = {
      type: "integer",
      description: `Verilen konuşmadaki müşterinin duygu durumunu analiz et ve duygu durumuna göre 0-10 arasında bir sayı ver. 
              0: en öfkeli. 10:en sakin`,
    };
  
    const is_finished = {
      type: "boolean",
      description: `Sonbetin sonlanıp sonlanmadığını veya müşterinin tüm isteklerinin yerine getirilip getirilmediğini belirle. 
       kiralama ve rezervasyon durumlarında sohbetin sonlanmış olarak tanımlana bilmesi için  gerekli olan tüm bilgiler alınmalıdır.sohbet sonlandıysa true devam ediyorsa false döndür.`,
    };

    
  
      const scheme = 
                {
                type :"object",
                properties: {   
                  model_type: model_type,
                  model_val: model_val,
                  user_sentiment: user_sentiment,
                  is_finished: is_finished,

                },
                required: ["model_type", "model_val", "user_sentiment", "is_finished"],
              }
              
    

     const call_f = {
     name: "get_user_req",
     description:role.ROLE_FLOP,
     parameters: scheme}

    const response = await openAi.chat.completions.create({
      messages: messages,
      //  model: 'gpt-3.5-turbo',
      temperature:0.5, 
     // model: 'gpt-4-0613',
  //   model:'gpt-4-0125-preview',
      model :'gpt-4o',
  //  model:'gpt-4o',
     seed:123 ,
      functions: [
       call_f
      ],
      function_call: {name: "get_user_req"},
  });

  // console.log(response)
  
    res.status(200).send({ 
      
      bot: response
    });
 
  } catch (error) { 
    console.error(error)
    res.status(500).send(error || 'Something went wrong');
  }
})


app.post('/bilgi', async (req, res) => {
  try {
  
    
    const role = roles.ROLE_BILGI
    //  console.log(role)
    const messages = [ ...[{
      role:"system", 
      content: role
  }], ...req.body.messages];
   
  

    const response = await openAi.chat.completions.create({
      messages: messages,
      // model: 'gpt-3.5-turbo',
      // temperature:0.2, 
     // model: 'ft:gpt-3.5-turbo-0613:likyapix::8KvXd6y1',
      model :'gpt-4o-mini',
      // model:'gpt-3.5-turbo-1106',
      seed:123 
  });

    res.status(200).send({ 
      bot: response
    });
 
  } catch (error) { 
    console.error(error)
    res.status(500).send(error || 'Something went wrong');
  }
})

app.post('/rent', async (req, res) => {
  try {
    
    
  
    //  console.log(role)
    const messages = [ ...[{
      role:"system", 
      content: roles.ROLE_RENT
      }], ...req.body.messages];
   
  

    const response = await openAi.chat.completions.create({
      messages: messages,
      // model: 'gpt-3.5-turbo',
      temperature:0.8, 
      // model: 'gpt-4-0613',
      // model :'gpt-4o-2024-05-13',
      // model:'gpt-3.5-turbo-1106',
      model: 'gpt-4o-2024-05-13',
      seed:123 
  });

    res.status(200).send({ 
      bot: response
    });
 
  } catch (error) { 
    console.error(error)
    res.status(500).send(error || 'Something went wrong');
  }
})


app.post('/frontal', async (req, res) => {
  try {
    //  console.log(role)
    const role = `Bir vill kiralama firmasının websitesinde ziyaretçi ve asistan arasındaki konuşma sana sunulacak.
     Görevin bu konuşadan veri çıkarımı. İstenilen bilgiler şunalar: [model_type, model_val, user_sentiment, is_finished].
    model_type =
    --"model_villa: Belirli bir villanın adını belirtip o villa  ile ilgili bilgi  almak istiyor, villanın fiyatını ve özelliklerini soruyor.
    model_rent: Villa kiralamak istiyor, tatil için villa arıyor, belirli özellik , tarih, koşul bilgisi vererek konaklama arıyor.
    model_bilgi: Villa kiralama koşulları veya genel işleyiş  ile ilgili bilgi istiyor.
    model_sikayet: Herhangi bir konuda şikayeti var.
    model_rezervasyon: belirli bir villayı kiralamak veya rezervasyon yaptırmak.
    model_diger: diğer herşey
    Eğer bir villayı incelerken başka villa soruyor ise: model_rent "--.
    model_val = --"villa adı, kiralam koşulları, şikayet detayları, rezervasyon durumu, iletişim bilgileri, diğer bilgiler"--.
    user_sentiment: --"Verilen konuşmadaki müşterinin duygu durumunu analiz et ve duygu durumuna göre 0-10 arasında bir sayı ver"--.
    0: en öfkeli. 10:en sakin.
    is_finished: --"Sonbetin sonlanıp sonlanmadığını veya müşterinin tüm isteklerinin yerine getirilip getirilmediğini belirle. 
    model_rent için tarih , kişi sayısı bölge gibi gerekli tüm bilgiler alınmalıdır. sohbet sonlandıysa true devam ediyorsa false döndür.
    müşterinin iletişim bilgiler ialınamdan sohbet sonlandırılamaz"--.
    çıktın herzaman JSON formatında olmalıdır:
     {"model_type": "str", 
     "model_val":"str",
      "user_sentiment":"integer",
       "is_finished":"boolean"}.
    `

    // const chatt = req.body.messages.filter(ii => { return ii.role=='user' })

    const messages = [{
      role:"system", 
      content: role
      }, {
        role:'user',
        content:JSON.stringify(req.body.messages)
      }];
   
  

    const response = await openAi.chat.completions.create({
      messages: messages,
      // model: 'gpt-3.5-turbo',
        temperature:0.1, 
      // model: 'gpt-4-0613',
      // model :'gpt-4o-2024-05-13',
      // model:'gpt-3.5-turbo-1106',
      model: 'gpt-4o-mini',
      response_format: { type: "json_object" }, 
  });

    res.status(200).send({ 
      bot: response
    });
 
  } catch (error) { 
    console.error(error)
    res.status(500).send(error || 'Something went wrong');
  }
})



app.post('/extract', async (req, res) => {
  try {
    //  console.log(role)
    const role = `Bir villa kiralama firmasının websitesinde ziyaretçi ve asistan arasındaki konuşma sana sunulacak. 
    görevin, müşteri temsilcisine mail ile gönderilmek üzere bu konuşmada müşteri isteğinin  bir özetini çıkarmak.
    Bu konuşmadan alman gereken ilgiler.
    ozet = müşteriden alınan gerekli bütün bigilerin vey müşteri talebinin bir özeti.
    niyet =  müşteri niyeti, kiralamak için villa arıyor:1,  bir villaya rezervasyon yaptırmak istiyor:2, diğer:3 .
    telefon = müşteri telefon numarası.
    isim = Müşteri adı soyadı.
    kurallar:
    - tüm çıktılar şu JSON  formatında olmalıdır: {"ozet": "str", "niyet":"integer", "telefon":"string", "isim":"string"}.
    - eğer konuşma müşteri temsilcisine gönderilmeyecek kadar önemsiz ise {"ozet": null }.
    - konuşmada müşteri telefon numarası yok ise {"ozet": null }.
    `

    // const chatt = req.body.messages.filter(ii => { return ii.role=='user' })

    const messages = [{
      role:"system", 
      content: role
      }, {
        role:'user',
        content:JSON.stringify(req.body.messages)
      }];
   
  

    const response = await openAi.chat.completions.create({
      messages: messages,
      // model: 'gpt-3.5-turbo',
        temperature:0.1, 
      // model: 'gpt-4-0613',
      // model :'gpt-4o-2024-05-13',
      // model:'gpt-3.5-turbo-1106',
      model: 'gpt-4o',
      response_format: { type: "json_object" }, 
  });

    res.status(200).send({ 
      bot: response
    });
 
  } catch (error) { 
    console.error(error)
    res.status(500).send(error || 'Something went wrong');
  }
})

app.post('/main', async (req, res) => {
    try {
      
      //  console.log(role)
      const messages = [ ...[{
        role:"system", 
        content: roles.ROLE_MAIN
        }], ...req.body.messages];

      const response = await openAi.chat.completions.create({
        messages: messages,
        // model: 'gpt-3.5-turbo',
        // temperature:0.8, 
        // model: 'gpt-4-0613',
        // model :'gpt-4o-2024-05-13',
        // model:'gpt-3.5-turbo-1106',
        model: 'gpt-4o',
        seed:123 
    });
  
      res.status(200).send({ 
        bot: response
      });
   
    } catch (error) { 
      console.error(error)
      res.status(500).send(error || 'Something went wrong');
    }
  })

  // villa asistan
 app.post('/villa', async (req, res) => {
    try {
      
      
      const role = roles.ROLE_VILLA
     
      const messages = [ ...[{
        role:"system", 
        content: role+JSON.stringify(req.body.vil_data)
    }], ...req.body.messages];
     
     
      const response = await openAi.chat.completions.create({
        messages: messages,
        // model: 'gpt-3.5-turbo',
        // temperature:0.2, 
        model: 'gpt-4o',
        // model :'gpt-4o-2024-05-13'
        // model:'gpt-3.5-turbo-1106',
       
    });
  
      res.status(200).send({ 
        bot: response
      });
   
    } catch (error) { 
      console.error(error)
      res.status(500).send(error || 'Something went wrong');
    }
  })

 
  app.post('/', async (req, res) => {
    try {
      const role = roles.ROLE_FILTER
      const messages = [ ...[{
        role:"system", 
        content: role
      }], ...req.body.messages];
  
     // console.log(messages)
      const tools = [
        {
          type: "function",
          function: {
            name: "filter_data",
            description: role.ROLE_FLOP,
            parameters: {
              type: "object",
              properties: {
                model_type: {
                  type: "string",
                  description: "Konuşmadaki müşteri isteğinin kategirize et",
                },
                model_val: {
                  type: "string",
                  description: "Konuşmadaki müşterinin isteği",
                },
                is_finished: {
                  type: "string",
                  description: "Konuşmanın sonlanıp sonlanmadığını belirle",
                },
              
                
              },
              required: ["model_type", "model_val", "is_finished"],
            },
          },
        },
      ];
    // const scheme = {
    //   type :"object",
    //   description:roles.ROLE_FILTER,
    //   properties: {
       
    //     model : {
    //       type: "object",
    //       description:'verilen içeriğin ait olduğu modeli sınıflandır ve  değerini belirle',
    //       properties: {
    //           model_type: { type:"string"},
    //          model_val: { type:"string"}
              
    //       }
    //     }

    //   },
    //   required : ["model"]
    // }
     
    

      const response = await openAi.chat.completions.create({
        messages: messages,
        // model: 'gpt-3.5-turbo',
        // temperature:0.4, 
        model: 'gpt-4o',
    //   model:'gpt-4-0125-preview',
        // model :'gpt-4o-2024-05-13'
      //  model:'gpt-3.5-turbo-1106',
      seed:123 ,
      tools: tools,
      tool_choice: "auto", // auto is default, but we'll be explicit
        // functions: [
        //   {name: "get_user_req", "parameters": scheme}
        // ],
        // function_call: {name: "get_user_req"},
    });

    // console.log(response)
    
      res.status(200).send({ 
        
        bot: response
      });
   
    } catch (error) { 
      console.error(error)
      res.status(500).send(error || 'Something went wrong');
    }
  })


  app.post('/rent3', async (req, res) => {
    try {
     
      
      const role = roles.ROLE_RENT
     
      const messages = [ ...[{
        role:"system", 
        content: role
    }], ...req.body.messages];


    const scheme = {
      type :"object",
   //   description: "Müşteri villa kiralamak istiyor. Müşteriye en uygun villayı bulmaya çalışcaksın bun nednele müşteriden bazı bilgiler almann gerek ",
      description: role,
      properties: {
        cevap: {
            type:"string",
            description: "Müşteriye vereceğin cevap veya isteyeceğin bilgi"
        },
        data : {
          type: "object",
          description:'Villa kiralama için verilen bilgileri ve özellikleri filterele, tarih formatı : dd/mm/YYYY, geçerli yıl:' +currentYear,
          properties: {
              date: { 
                type:"object",
              
                properties: {
                  tarih_tipi: {
                    type:'string',
                    description:'Kiralama tarihlerini sınıflandır.esnek tatil periodu: esnek, kesin veya belirli taihler: net'
                  },
                  rez_giris: {
                    type:'string',
                    description:'giriş tarihleri veya tatil başlangıç tarihini ayıkla'
                  },
                  rez_cikis: {
                    type:'string',
                    description:'çıkış tarihleri, tatil bitiş  tarihini ayıkla'
                  },

                  esnek_date: {
                    type:"object",
                    description:"esnek tatil tarihlerini ayıkla, ay ve kaç gece kiralanacağı",
                    properties: {
                       ay:{
                        type:"integer",
                        description:"hangi ayda kiralama yapılacağı bilgisini ayıkla"
                       },
                       stay:{
                        type:"integer",
                        description:"kaç gece kiralama yapacağı bilgisini ayıkla"
                       }
                    }
                   
                  }


                } 
              },
              butce: {
                type:'integer',
                description:'Müşterinin maximum kiralama bütçesi'
              },
              info: {
                type:'boolean',
                description:'Müşteriden yari kadar bilgi alınıp alınmadığını belirle: true yada false'
              },
              misafir: {
                type:'integer',
                description:'toplam misafir sayısını belirle'
              },
              locations: {
                type:'array',
                description: 'Tatil için tercih ettiği bölgeler',
                items: {
                  type:"string"
                }
              },
              villa_tipi: {
                type:'array',
                description: 'Kiralanacak villanın tipi',
                items: {
                  type:"string"
                }
              },
              villa_ozellik: {
                type:'array',
                description: 'Kiralanacak villanın özellikleri',
                items: {
                  type:"string"
                }
              },
              bilgiler: {
                type:'boolean',
                description: 'bilgilerin tümünü aldın mı?',
               
              }
            
              
          }
        }

      },
      required : ["cevap", "data"]
    }
     
    

      const response = await openAi.chat.completions.create({
        messages: messages,
        // model: 'gpt-3.5-turbo',
      //temperature:0.3, 
       model: 'gpt-4-0613',

       
      
      seed:123 ,
        functions: [
          {name: "get_user_req", "parameters": scheme}
        ],
        function_call: {name: "get_user_req"},
    });
  
      res.status(200).send({ 
        bot: response
      });
   
    } catch (error) { 
      console.error(error)
      res.status(500).send(error || 'Something went wrong');
    }
  })
  

  app.post('/whp',   (req, res) => {
    
    // const securityToken = req.params.security_token;
    // const body = req.body;

    // const instanceId = body.instanceId;
    // const eventName = body.event;
    // const eventData = body.data;

    // if (securityToken == null || instanceId == null || eventName == null || eventData == null) {
    //     console.log('Invalid request');
    //     res.sendStatus(400);
    //     return;
    // }

    // // check if the security token and the instanceId match in our records
    // if (process.env.WWSECRET !== securityToken) {
    //     console.log('Authentication failed');
    //     res.sendStatus(401);
    //     return;
    // }
    // console.log(req.params)
    // handleMesage(req.body.data)
    res.status(200).send({
        message:'test'
    }) 
  })
  
  app.post('/whp-test', async  (req, res) => {
    // const r = await mTest(req.body)
    res.status(200).send({
        message: 'Endpoint temporarily disabled'
    }) 
  })
  
  

  
  app.listen(process.env.PORT, () => console.log('AI server started on http://localhost:'+process.env.PORT))

  