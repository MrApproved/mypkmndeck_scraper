const https = require("https");
const jsdom = require("jsdom");
const fs = require("fs");

var setsToExport = [];
JSON.parse(fs.readFileSync("sets.json", "utf8")).forEach((s) => {
 setsToExport.push(s);
});

let body = "";
let download = true;
let cards = [];
let debug = false;
let agent = new https.Agent({ keepAlive: false, maxSockets: Infinity });

(async () => {
 for (const s of setsToExport.filter((set) => set.split("---")[1] !== "DONE")) {
  var series = s.split(" - ")[0].toLowerCase().replaceAll(" ", "-");
  var set = s.split(" - ")[1].split("|")[0].toLowerCase().replaceAll(" ", "-");
  var key = s.split("|")[1].toLowerCase();
  await scrap(series, set, key);
  cards = [];
  body = "";
  console.log("SET EXTRACTED");
 }

 console.log("COMPLETED");
})();

async function scrap(series, set, key) {
 return new Promise((resolve) => {
  let options = {
   hostname: "pkmncards.com",
   port: 443,
   path: `/?s=set%3A${key}&display=full&sort=date&order`,
   method: "GET",
   agent: agent,
  };
  console.log(
   `${series} - ${set} - ${key} - URL: https://${options.hostname}${options.path}`,
  );
  let request = https.request(options, (result) => {
   result.on("data", (d) => {
    body += d;
   });

   result.on("end", async () => {
    request.destroy();
    const dom = new jsdom.JSDOM(body);
    const document = dom.window.document;
    const cardEntries = document.body.querySelectorAll(".entry");

    if (!fs.existsSync(`${series}/${set}`)) {
     fs.mkdirSync(`${series}/${set}/images/`, { recursive: true });
    }

    for (const x of cardEntries) {
     if (debug) console.log("extract card");
     var type = x.querySelector(".type-evolves-is .type a").textContent;
     var colours = ExtractColours(x, type);
     var directory = `${series}/${set}/images/`;
     var cardNumber = x.querySelector(
      ".release-meta .number-out-of .number a",
     ).textContent;
     var imageSrc = GatherImageName(directory, cardNumber);

     var card = new PokemonCard(
      x.querySelector(".name-hp-color .name a").textContent,
      type,
      x.querySelector(".type-evolves-is .stage a")?.textContent,
      colours,
      series,
      set,
      cardNumber,
      imageSrc,
     );

     card.log();
     cards.push(card);

     await DownloadImage(
      x.querySelector(".card-image-area .card-image").attributes["src"].value,
      card,
     );
    }

    fs.writeFileSync(`${series}/${set}/cards.json`, JSON.stringify(cards));

    resolve(() => {});
   });
  });

  request.on("error", (e) => {
   console.error(`Error: ${e.message}`);
  });

  request.IDID = crypto.randomUUID();
  request.end();
 });
}

async function DownloadImage(url, card) {
 return new Promise((resolve) => {
  console.log(url);

  if (!fs.existsSync(card.imageSrc)) {
   let data = "";
   let options = {
    host: "pkmncards.com",
    path: url.split("https://pkmncards.com")[1],
    port: 443,
    method: "GET",
    agent: agent,
   };
   let request = https.request(options, (result) => {
    result.on("data", (d) => {
     data += d;
    });
    result.on("end", async () => {
     request.destroy();
     resolve(() => {});
    });

    var file = fs.createWriteStream(card.imageSrc);
    result.pipe(file);
   });
   request.end();
  } else {
   resolve(() => {});
  }
 });
}

function ExtractColours(ele, type) {
 if (type.toLowerCase() === "pokémon") {
  var colours = [];
  var domColours = ele.querySelectorAll(".name-hp-color .color abbr");
  if (domColours.length > 1) {
   colours[1] = domColours[1].attributes["title"].value;
  }
  colours[0] = domColours[0].attributes["title"].value;

  return colours;
 }
 return undefined;
}

function GatherImageName(directory, cardNumber) {
 return `${directory}${cardNumber}.jpg`;
}

class PokemonCard {
 constructor(name, type, stage, colours, series, set, cardNumber, image) {
  this.name = name;
  this.type = type;
  this.stage = stage;
  this.colours = colours;
  this.series = series;
  this.set = set;
  this.cardNumber = cardNumber;
  this.imageSrc = image;
 }

 log() {
  if (debug) {
   console.log(`Name: ${this.name}`);
   console.log(`Type: ${this.type}`);
   console.log(`Stage: ${this.stage}`);
   if (this.colours !== undefined)
    console.log(`Colours: ${this.colours[0]}, ${this.colours[1]}`);
   console.log(`Series: ${this.series}`);
   console.log(`Set: ${this.set}`);
   console.log(`Card Number: ${this.cardNumber}`);
   console.log(`Image: ${this.imageSrc}`);
  }
 }
}

class ImageToDownload {
 constructor(imgSrc, fileLocation) {
  this.imgSrc = imgSrc;
  this.fileLocation = fileLocation;
 }
}
