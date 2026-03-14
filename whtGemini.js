import { createRequire } from "module";
import * as dotenv from 'dotenv'
const require = createRequire(import.meta.url);
import axios  from 'axios';
import moment  from 'moment';
dotenv.config()
const { GoogleGenerativeAI, Tools, HarmBlockThreshold, HarmCategory, FunctionDeclarationSchemaType} = require("@google/generative-ai");

const GEMINI_PRO_2 = "gemini-1.0-pro";
const GEMINI_PRO_1 = "gemini-1.0-pro-001";
const GEMINI_PRO_15 = "gemini-1.5-pro"


const safetySettings = [
  {
    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
];
// Get the current year
const currentYear = moment().format('YYYY');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_KEY );


const dates = {
    type :FunctionDeclarationSchemaType.OBJECT,
    description:'Verilen konuşmadaki rezzervasyon giriş ve çıkış tarihlerinin döndür. tarih formatı dd/mm/YYYY şeklinde olması. tarih bilgisi yok ise her iki değeri de null döndür. yıl bilgisi yok ise yıl = '+currentYear,
    properties: {
        check_in_date: { type:FunctionDeclarationSchemaType.STRING},
        check_out_date: { type:FunctionDeclarationSchemaType.STRING}
        
    },
    required : ["check_in_date","check_out_date"]
  }

const side = {
    type :FunctionDeclarationSchemaType.STRING,
    description:`Metindeki rezervasyonun durumunu sınıflandır.
    1.  şu veya benzeri kelimeler varsa [kapatalım, satıldı, kiralandı, satış, .. ] type: satis.
    2.  şu veya benzeri kelimeler varsa [iptal, açıldı, satabilirsiniz, müsait, ]  type: iptal.
    3.  şu veya benzeri kelimeler varsa [opsiyon, opsiyonlanmıştır]  type: opsiyon.
    metinde iki durum  görüle bilir metin sonundaki durum geçerli durumdur`,
   
  }


const villa = {
    type :FunctionDeclarationSchemaType.STRING,
    description:'Verilen konuşmadaki rezervasyon yapıllan villa yada apartın adı. villa adı yok ise null döndür',
   
  }

const tools = [
    {
      functionDeclarations: [
        {
          name: "filter",
          description:  'Sana bir metin sağlanacak. bu metinde [villa adı] , rezervasyon [giriş tarihi] ve [çıkış tarihi] , [rezervasyon tipi] bilgiler ivar ise bu bilgileri JSON olarak sunacaksın',
          parameters: {
            type: FunctionDeclarationSchemaType.OBJECT,
            properties: {
            //  villa_name: { type:FunctionDeclarationSchemaType.STRING},
            //   check_in_date: { type:FunctionDeclarationSchemaType.STRING},
            //   check_out_date: { type:FunctionDeclarationSchemaType.STRING},
              booking_side : side,
              dates : dates,
              villa_name:villa,
            },

            required:['villa_name','booking_side', 'dates'] //, 'check_in_date', 'check_out date', 
           
          },
        },
      ],
    },
  ];



const model = genAI.getGenerativeModel({ model: GEMINI_PRO_1 ,  tools, safetySettings  },{ apiVersion: "v1beta" });

const generationConfig = {
    temperature: 0.6,
    maxOutputTokens: 500,
  };

const geminiModel = async (data) => {


    const result = await model.generateContent(data.user_message);

    console.log(result.response.candidates[0].content.parts[0])
    return result.response.candidates[0]
    

}

const gptModel = async (data) => {
    
}

const processData = async(data) => {
    
    console.log(data.user_message)

    try {
          
       const resp =  await geminiModel(data)

       return resp
        
      } catch (error) { 
        console.error(error)
       
      }
}

export default processData;