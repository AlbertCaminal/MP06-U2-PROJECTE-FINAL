require('dotenv').config();
const express = require('express');
const fs = require('fs');
const { MongoClient, ObjectId } = require('mongodb');

const app = express();
app.use(express.json());
app.use(express.static('public'));

const DATA_FILE = './alertes.json';
const readData = () => JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
const writeData = (data) => fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));

const usarMongo = process.env.MONGO_URI && !process.env.MONGO_URI.includes('usuari:password');
const client = usarMongo ? new MongoClient(process.env.MONGO_URI) : null;

async function connectarDB() {
  if (!usarMongo) {
    // Fase 1: BBDD local amb alertes.json
    app.get('/api/alertes', (req, res) => res.json(readData()));
    app.post('/api/alertes', (req, res) => {
      const dades = readData();
      const novaAlerta = { id: Date.now().toString(), ...req.body };
      dades.push(novaAlerta);
      writeData(dades);
      res.status(201).json(novaAlerta);
    });
    app.put('/api/alertes/:id', (req, res) => {
      let dades = readData();
      const index = dades.findIndex(a => a.id === req.params.id);
      if (index !== -1) {
        dades[index] = { ...dades[index], ...req.body };
        writeData(dades);
        res.json(dades[index]);
      } else res.status(404).send("No trobat");
    });
    app.delete('/api/alertes/:id', (req, res) => {
      let dades = readData();
      dades = dades.filter(a => a.id !== req.params.id);
      writeData(dades);
      res.json({ missatge: "Eliminat" });
    });
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => console.log(`Servidor (BBDD local) a http://localhost:${PORT}`));
    return;
  }

  try {
    await client.connect();
    const db = client.db('meteoDB');
    const alertesCol = db.collection('alertes');
    console.log("Connectat a MongoDB Atlas");

    // GET - Llistar
    app.get('/api/alertes', async (req, res) => {
      const resultat = await alertesCol.find().toArray();
      res.json(resultat);
    });

    // POST - Crear
    app.post('/api/alertes', async (req, res) => {
      const resultat = await alertesCol.insertOne(req.body);
      res.status(201).json(resultat);
    });

    // PUT - Editar
    app.put('/api/alertes/:id', async (req, res) => {
      const id = req.params.id;
      await alertesCol.updateOne(
        { _id: new ObjectId(id) },
        { $set: req.body }
      );
      res.json({ missatge: "Actualitzat" });
    });

    // DELETE - Eliminar
    app.delete('/api/alertes/:id', async (req, res) => {
      const id = req.params.id;
      await alertesCol.deleteOne({ _id: new ObjectId(id) });
      res.json({ missatge: "Eliminat" });
    });

    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => console.log(`Servidor a http://localhost:${PORT}`));
  } catch (err) {
    console.error("Error connectant a Mongo:", err);
  }
}

connectarDB();
