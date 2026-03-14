import axios  from "axios";


import * as dotenv from 'dotenv'

dotenv.config()


export async function  getGroupInfo(id) {


    const options = {
        method: 'POST',
        url: 'https://waapi.app/api/v1/instances/'+process.env.W_INSTANE+'/client/action/get-group-info',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          authorization: 'Bearer '+process.env.W_TOKEN
        },
        data: {chatId: id } //'120363254191026780@g.us'
      };

      try {

        const  resp = await  axios.request(options)
       
        return resp.data

      } catch (e) {
          return null
      }
}


export async function  getMesages(id) {


    const options = {
        method: 'POST',
        url: 'https://waapi.app/api/v1/instances/'+process.env.W_INSTANE+'/client/action/fetch-messages',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          authorization: 'Bearer '+process.env.W_TOKEN
        },
        data: {chatId: id, limit: 2}
      };

      try {

        const  resp = await  axios.request(options)
        return resp.data

      } catch (e) {
          return null
      }
}


export async function sendMessage(message) {
        
        const options = {
          method: 'POST',
          url:  "https://waapi.app/api/v1/instances/"+process.env.W_INSTANE+"/client/action/send-message",
          headers: {
            accept: 'application/json',
            'content-type': 'application/json',
            authorization: "Bearer "+process.env.W_TOKEN
          },
          data: {
           chatId: process.env.NOTF_GROUP_ID,
           message: message}
        };

        axios
          .request(options)
          .then(function (response) {
            console.log(response.data);
          })
          .catch(function (error) {
            console.error(error);
          });
}



export function sendSeen(id) {

    const options = {
        method: 'POST',
        url: 'https://waapi.app/api/v1/instances/'+process.env.W_INSTANE+'/client/action/send-seen',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          authorization: 'Bearer '+process.env.W_TOKEN
        },
        data: {chatId: id}
      };
      
      axios
        .request(options)
        // .then(function (response) {
        //   console.log(response.data);
        // })
        // .catch(function (error) {
        //   console.error(error);
        // });
}