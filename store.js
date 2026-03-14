import moment from 'moment';
import { readFileSync, writeFileSync, existsSync } from 'fs';

// Kullanım örneği
const filePath = `history/chat_${moment().format('DD_MM_YY')}.json`; 
// JSON dosyasındaki verileri okuyan fonksiyon
function readJSONFromFile() {
   
    try {
        const jsonData = readFileSync(filePath, 'utf8');
        return JSON.parse(jsonData);
    } catch (error) {
        console.error("Hata:", error.message);
        return [];
    }
}


function checkAndCreateFile(filePath) {
    if (!existsSync(filePath)) {
        writeFileSync(filePath, '[]', 'utf8');
        console.log("Dosya başarıyla oluşturuldu.");
    } else {
        console.log("Dosya zaten mevcut.");
    }
}
// JSON verisini dosyaya yazan fonksiyon
function writeJSONToFile(data) {
    try {
        const jsonData = JSON.stringify(data, null, 4);
        writeFileSync(filePath, jsonData, 'utf8');
        console.log("Veri başarıyla dosyaya yazıldı.");
    } catch (error) {
        console.error("Hata:", error.message);
    }
}

// Yeni veriyi dosyadaki verilere ekleyen fonksiyon
export function addDataToFile(newData) {
    checkAndCreateFile(filePath);
    let jsonData = readJSONFromFile();
    jsonData.push(newData);
    writeJSONToFile(jsonData);
}

