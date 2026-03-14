import * as dotenv from 'dotenv'
import  express  from 'express'
import OpenAI from 'openai';
import cors from 'cors'



dotenv.config()
const openAi = new OpenAI({
    apiKey: process.env.GPT_KEY,
  }
)

const app = express()  
app.use(cors())
app.use(express.json())

app.get('/', async  (req, res) => {
    res.status(200).send({
        message:'gpt server'
    }) 
})



const roles = {
     pos_role:" Bir girişim fikri geliştiriyoruz ve bir argüman üzerinde tartışıyoruz sen bu argüman üzerinde pozitif ve yaratıcı ve pozitif  fikir üreteceksin. her seferinde tek bir fikir",
  neg_role :" Bir girişim fikri geliştiriyoruz ve bir argüman üzerinde tartışıyoruz sen bu argümanın olası riskli venegatif tarafları üzerinde yoğunlaşacaksın ve bu yönde argüman üreteceksin, her seferinde tek arguman",
   ref_role : " Bir girişim fikri geliştiriyoruz sana pozitif ve negatif argümanlar verilecek ve sen bunların hangisinin daha mantıklı olduğunu belirleyceksin, önerilede bulunacaksın ",

}

  app.post('/', async (req, res) => {
    try {
      const roleType = req.body.role
      
      const role = roles[roleType]
      //  console.log(role)
      const messages = [ ...[{
        role:"system", 
        content: role
    }], ...req.body.messages];


    const scheme = {
      type :"object",
      properties: {
        cevap: {
            type:"string",
            description: "senin cevabın"
        },
        side : {
          type: "string",
          description:'verilen argümanlardan hangisinin daha mantıklı olduğuma karar ver,side = pozitif veya negatif',
          
        }

      },
      required : ["side", "cevap"]
    }
     
    
     const propmts = {
        messages: messages,
        // model: 'gpt-3.5-turbo',
        temperature:0.2, 
        model: 'gpt-4-0613',
        
           }

    if (req.body.role == 'ref_role') {
        propmts.functions = {name: "get_user_req", "parameters": scheme}
        propmts.function_call = {name: "get_user_req"}
    }

    
      const response = await openAi.chat.completions.create(propmts);
  
      res.status(200).send({ 
        bot: response
      });
   
    } catch (error) { 
      console.error(error)
      res.status(500).send(error || 'Something went wrong');
    }
  })
  

  app.listen(5007, () => console.log('AI server started on http://localhost:5007'))




  // app.post('/extract2', async (req, res) => {
  //   try {
  //      const chatt = req.body.messages.filter(ii => { return ii.role=='user' })
  
  
  //     console.log(chatt)
  //     const messages = [{
  //       role:"system", 
  //       content: `Bir villa kiralama firmasının websitesinde ziyaretçi ve asistan arasındaki konuşmada müşlterinin söyledikleri sana sunulacak. 
  //       görevin, müşteri temsilcisine  gönderilmek üzere bu konuşmanın bir özetini çıkarmak ve bazı verileri ayıklamak`
  //       }, {
  //         role:'user',
  //         content:JSON.stringify(chatt)
  //       }];
    
  
  
  
  //   const inter_type = {
  //       type: "string",
  //       description: `Verilen konuşmadaki müşteri isteğini sınıflandır.
  //        sınıfın alabileceği değerler şunlardır : rent, rez, diger, null
  //        rent : kiralamak için bir villa arıyor.
  //        rez : belirli bir villayı kiralamak istiyor.
  //        diger: diğer.
  
  //         `,
  //     };
  //     const ozet = {
  //       type: "string",
  //       description: ` verilen konuşmadaki müşteri isteğininin  bir özeti . tatil tarihleri ,müşteri bütçesi, 
  //           kişi sayısı , müşteri notu, villa tipi ve özellikleri, müşteri notu ,
  //           yani müşterinin villa kiralama ile ilgili kriterleri, villa adı , şikayeti notu ve müşteri iletişim  bilgileri gibi kritik bilgilerin tamamı.
                
  //               `,
  //     };
    
  //     // const user = {
  //     //   type: "string",
  //     //   description: `Verilen konuşmadaki müşterinin isim soyisim telefon ve diğer iletişim bilgileri .`,
  //     // };
  
  //     const validation = {
  //       type: "boolean",
  //       description: `1. Verilen konuşmadaki müşterinin telefon numarası eksik ise: false.
  //                     2. Müşteri temsilcisine gönderilmeyecek kadar önemsiz bir konuşmaysa: false `,
  //     };
    
     
  
      
    
  //       const scheme = 
  //                 {
  //                 type :"object",
  //                 properties: {   
  //                   type: inter_type,
  //                   ozet: ozet,
  //                   // user : user,
  //                   validation:validation
  
  //                 },
  //                 required: ["type", "ozet","validation"],
  //               }
                
      
  
  //      const call_f = {
  //      name: "get_user_req",
  //      description:`Bir villa kiralama firmasının websitesinde ziyaretçi ve asistan arasındaki konuşmada müşlterinin söyledikleri sana sunulacak. 
  //      görevin, müşteri temsilcisine  gönderilmek üzere bu konuşmanın bir özetini çıkarmak ve bazı verileri ayıklamak`,
  //      parameters: scheme}
  
  //     const response = await openAi.chat.completions.create({
  //       messages: messages,
  //       // model: 'gpt-3.5-turbo',
  //       temperature:0.1, 
  //      // model: 'gpt-4-0613',
  //   //   model:'gpt-4-0125-preview',
  //       // model :'gpt-4-1106-preview'
  //     model:'gpt-4-turbo-2024-04-09',
  //      seed:123 ,
  //       functions: [
  //        call_f
  //       ],
  //       function_call: {name: "get_user_req"},
  //   });
  
  //   // console.log(response)
    
  //     res.status(200).send({ 
        
  //       bot: response
  //     });
   
  //   } catch (error) { 
  //     console.error(error)
  //     res.status(500).send(error || 'Something went wrong');
  //   }
  // })