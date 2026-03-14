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


// Get the current year
const currentYear = moment().format('YYYY');


const app = express()  
app.use(cors())
app.use(express.json())

app.get('/', async  (req, res) => {
    res.status(200).send({
        message:'gpt server'
    }) 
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
      model :'gpt-4-1106-preview',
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


app.post('/scheme', async (req, res) => {
    try {
      const roleType = req.body.role
      
      const role = process.env[roleType]
      //  console.log(role)
      const messages = [ ...[{
        role:"system", 
        content: role
    }], ...req.body.messages];
     
    

      const response = await openAi.chat.completions.create({
        messages: messages,
        // model: 'gpt-3.5-turbo',
        // temperature:0.2, 
        model: 'gpt-4-0613',
        // model :'gpt-4-1106-preview'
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

  // villa asistan
  app.post('/villa', async (req, res) => {
    try {
      
      
      const role = roles.ROLE_VILLA
     
      const messages = [ ...[{
        role:"system", 
        content: role+req.body.data
    }], ...req.body.messages];
     

    console.log('-----------',messages)
    

      const response = await openAi.chat.completions.create({
        messages: messages,
        // model: 'gpt-3.5-turbo',
        // temperature:0.2, 
        model: 'gpt-4-0613',
        // model :'gpt-4-1106-preview'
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

 
  app.post('/', async (req, res) => {
    try {
      const role = roles.ROLE_FILTER
      const messages = [ ...[{
        role:"system", 
        content: role
      }], ...req.body.messages];
  
    

    const scheme = {
      type :"object",
      description:roles.ROLE_FILTER,
      properties: {
       
        model : {
          type: "object",
          description:'verilen içeriğin ait olduğu modeli sınıflandır ve  değerini belirle',
          properties: {
              model_type: { type:"string"},
             model_val: { type:"string"}
              
          }
        }

      },
      required : ["model"]
    }
     
    

      const response = await openAi.chat.completions.create({
        messages: messages,
        // model: 'gpt-3.5-turbo',
        temperature:0.4, 
        model: 'gpt-4-0613',
    //   model:'gpt-4-0125-preview',
        // model :'gpt-4-1106-preview'
      //  model:'gpt-3.5-turbo-1106',
      seed:123 ,
        functions: [
          {name: "get_user_req", "parameters": scheme}
        ],
        function_call: {name: "get_user_req"},
    });

    console.log(response)
    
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
  
  app.post('/whp', async (req, res) => { 
        
    let number = req.body.data.from 
    let msg = req.body.data.body
    number = number.split('@')[0].slice(-10)
    if(req.body.data.author !='') {
      number = req.body.data.author.split('@')[0].slice(-10)
    }
    console.log(req.body.data)

    if (req.body.data.quotedMsg.body) {
      msg = req.body.data.quotedMsg.body + ' \n'+msg
    }

    console.log(msg)
   


    const role = "Sana bir metin sağlanacak. bu metinde villa adı , rezervasyon giriş ve çıkış tarihi var ise bu bilgileri filtereleyeceksin";
const descRez = `Metindeki rezervasyonun durumunu sınıflandır.
1.  şu veya benzeri kelimeler varsa[kapatalım, satıldı, kiralandı, satış, .. ] type: satis.
2.  şu veya benzeri kelimeler varsa [iptal, açıldı, satabilirsiniz, müsait, opsiyon ..]  type: iptal.
metinde iki durum da görüle bilir metin sonundaki durum geçerli durumdur`;

const messages = [
    {"role": "system", "content": role},
    {"role": "user", "content": msg}
];

const scheme = {
    "type": "object",
    "properties": {
        "villa": {
            "type": "string",
            "description": "Eğer varsa metindeki villa adı yoksa null döndür"
        },
        "side": {
            "type": "string",
            "description": descRez
        },
        "dates": {
            "type": "array",
            "description": "metindeki rezervasyon tarihleri, tarih formatları: dd/mm/YYY. eğer yıl bilgisi yoksa yıl:2024 olarak belirle",
            "items": {
                "type": "object",
                "properties": {
                    "rez_giris": {
                        "type": "string",
                        "description": "Rezervasyon giriş veya başlangıç tarihi"
                    },
                    "rez_cikis": {
                        "type": "string",
                        "description": "Rezervasyon çıkış veya bitiş tarihi"
                    }
                }
            }
        }
    },
    "required": ["satis", "villa", "dates"]
};

const response = await openAi.chat.completions.create({
      messages: messages,
      // model: 'gpt-3.5-turbo',
      temperature:0.3, 
    model: 'gpt-4-0613',
      // model :'gpt-4-1106-preview'
     model:'gpt-3.5-turbo-1106',
    seed:123 ,
      functions: [
        {name: "get_user_req", "parameters": scheme}
      ],
      function_call: {name: "get_user_req"},
    });
  
    const resp = JSON.parse(response.choices[0].message.function_call.arguments)
    
    // res.status(200).send('selam')
    let pdata = {
           token: 'abcdefg',
           phone:number, ...resp
    }
    console.log(pdata)
    try {
      
      const response = await axios.post('https://demo.likyapix.com/api/v1/gpt-wht', pdata);
  
   
      console.log(response.data);
  
      
      res.status(200).json({ success: true, data: response.data });
    } catch (error) {
      
      console.error(error);
      res.status(500).json({ success: false, error: 'Internal Server Error' });
    }


  });
  
  app.listen(5007, () => console.log('AI server started on http://localhost:5007'))

 