// import Anthropic from '@anthropic-ai/sdk';
// import axios from "axios";
// import moment from "moment";
// import OpenAI from "openai";
// import * as dotenv from "dotenv";

// const anthropic = new Anthropic({
//   apiKey: process.env.CLAUDE 
// });

// import roles from './roles.js'

// const currentYear = moment().format("YYYY");

// const role = ` Sana bir  bildirim veri dizisi sunulacak.
//      Görevin sana verilen veriden, villa adı, rezervasyon durumu, rezervasyon tarihleri bilgilerini kontol etmek ve bu bilgiler varsa bu bilgileri ayıklamak.
//     Konuşmada bu bilgilerden birden fazla buluna bilir en son bilgi geçerli olan bilgidir`;

//   const descRez = `verideki rezervasyonun durumunu sınıflandır. 
//                  sadece şu 3 durum görüle bilir = [ 'rezerve', 'iptal', 'opsiyon' ].
//                 rezerve = rezervasyon gerçekleşmiştir.
//                 opsiyon = belirli bir süreliğine opsiyonlanmıştır.
//                 iptal: rezervasyon veya opsiyon iptal edilmiştir.  
//                  verilen veride  birden fazla durum görüle bilir , en son görülen durum geçerli durumdur`;
//   const scheme = {
//     type: "object",
//     properties: {
//       rez_villa_name: {
//         type: "string",
//         description:
//           "Verilen yazışmadaki villa adı. Eğer  villa adı yoksa null döndür, en son kullanılan isim geçerli isimdir",
//       },
//       rez_side: {
//         type: "string",
//         description: descRez,
//       },
//       rez_dates: {
//         type: "object",
//         description:
//           "Verilen verideki rezervasyon tarihleri varsa bu bilgieleri ayıkla  tarih formatı= dd/mm/YYYY eğer yıl bilgisi yoksa  yıl=" +
//           currentYear,
       
//           properties: {
//             has_date: {
//               type: "boolean",
//               description:
//                 "Verilen veride tarih bilgisi varsa: true, yoksa : false",
//             },
//             rez_giris: {
//               type: "string",
//               description: "varsa rezervasyon giriş veya başlangıç tarihi.tarih formatı= dd/mm/YYYY",
//             },
//             rez_cikis: {
//               type: "string",
//               description: "varsa rezervasyon çıkış veya bitiş tarihi.tarih formatı= dd/mm/YYYY",
//             },  },  },
//     },
//     required: ["rez_villa_name", "rez_side", "rez_dates"],
//   };

// const tools = [
//     {
//       name: "get_rez_data",
//       description: "Verilen konuşmadaki istenilen verileri ayıklayıp ver",
//       input_schema: {
//         type: "object",
//         properties: {
//             rez_villa_name: {
//               type: "string",
//               description:
//                 "Verilen yazışmadaki villa adı. Eğer  villa adı yoksa null döndür, en son kullanılan isim geçerli isimdir",
//             },
//             rez_side: {
//               type: "string",
//               description: descRez,
//             },
//             rez_dates: {
//               type: "object",
//               description:
//                 "Verilen verideki rezervasyon tarihleri varsa bu bilgieleri ayıkla  tarih formatı= dd/mm/YYYY eğer yıl bilgisi yoksa  yıl=" +
//                 currentYear,
             
//                 properties: {
//                   has_date: {
//                     type: "boolean",
//                     description:
//                       "Verilen veride tarih bilgisi varsa: true, yoksa : false",
//                   },
//                   rez_giris: {
//                     type: "string",
//                     description: "varsa rezervasyon giriş veya başlangıç tarihi.tarih formatı= dd/mm/YYYY",
//                   },
//                   rez_cikis: {
//                     type: "string",
//                     description: "varsa rezervasyon çıkış veya bitiş tarihi.tarih formatı= dd/mm/YYYY",
//                   },  },  },
//           },
//           required: ["rez_villa_name", "rez_side", "rez_dates"],
//       },
//     },
//   ];

// export async function Claude(msgs) {
//   const message = await anthropic.beta.tools.messages.create({
//     max_tokens: 1024,
//     system:role,
//     messages:[{"role": "user", "content": 'villa kelebek 10-16 temmuz opsiyon'}],
//     // model: 'claude-3-opus-20240229',
//     model: 'claude-3-sonnet-2024022',
//     tools:tools
//   });

//   console.log(message.content);
// }



