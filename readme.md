# My Pokémon Deck - Scrapper

A NodeJS scrapper which uses [https://pkmncards.com/](https://pkmncards.com/) to grab all existing Pokémon cards hosted on the website and generates an array of cards with some details and the card image itself.

## Running Application

Execute the following within the src folder.

- npm install
- node app.js

The extractor can take hours as there are 22000+ cards currently released (05/2026), for each series a folder is created and within that folder a folder is create for each set. The set folder will contain a folder of images which have the card number.jpg and then a list of those cards are created as a JSON file.
