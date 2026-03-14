
// import * as dotenv from "dotenv";
// dotenv.config();

export async function textMe(message) {
    const url =
        "https://waapi.app/api/v1/instances/8534/client/action/send-message";
    const payload = {
        chatId: process.env.NOTF_GROUP_ID,
        message: message,
    };
    const headers = {
        accept: "application/json",
        "content-type": "application/json",
        authorization: "Bearer "+process.env.W_TOKEN, // Replace with your actual access token
    };

   const resp =   await fetch(url, {
        method: "POST",
        body: JSON.stringify(payload),
        headers: headers,
    })

    return 200

}
