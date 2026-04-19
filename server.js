const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());

// Conexão com MongoDB baseado na instrução: "banco mongo db fiap senha 15122003"
// Se for MongoDB Atlas, substitua a URI abaixo. Para local com usuário 'fiap' e senha '15122003':
const MONGO_URI = 'mongodb://fiap:15122003@localhost:27017/fiap?authSource=admin'; 
// Se não usar autenticação local mas apenas o nome do banco fiap, use:
// const MONGO_URI = 'mongodb://localhost:27017/fiap';

mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ Conectado ao MongoDB (fiap) com sucesso!'))
  .catch(err => console.error('❌ Erro ao conectar no MongoDB:', err));

// Definição do Schema (Tabela Aparelhos)
const AparelhoSchema = new mongoose.Schema({
  marca: String,
  modelo: String,
  cor: String,
  armazenamento: String,
  ean: String,
  imei: String,
  tipo_vitrine: String, // no JSON vem como tipoVitrine ou tipo_vitrine, manteremos genérico
  tipoVitrine: String,  
  status: String,
  loja_id: String,
  lojaId: String,       
  dataCadastro: { type: Date, default: Date.now }
});

const Aparelho = mongoose.model('Aparelho', AparelhoSchema);

// Rotas da API - Mantendo a mesma rota que o americamasio.html (Frontend) espera:
// http://localhost:8080/sistema-vitrine/api/aparelhos

const API_BASE = '/sistema-vitrine/api/aparelhos';

// Listar todos ou por loja_id
app.get(API_BASE, async (req, res) => {
  try {
    const { loja_id } = req.query;
    let query = {};
    
    // Suportar tanto loja_id quanto lojaId
    if (loja_id) {
      query = { $or: [{ loja_id: loja_id }, { lojaId: loja_id }] };
    }
    
    const aparelhos = await Aparelho.find(query);
    
    // Mapear o id interno do Mongo (_id) para a propriedade "id" que o frontend espera
    const resposta = aparelhos.map(ap => {
      const obj = ap.toObject();
      obj.id = obj._id;
      return obj;
    });

    res.json(resposta);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar aparelhos' });
  }
});

// Criar
app.post(API_BASE, async (req, res) => {
  try {
    const novoAparelho = new Aparelho(req.body);
    const salvo = await novoAparelho.save();
    
    const obj = salvo.toObject();
    obj.id = obj._id;
    res.status(201).json(obj);
  } catch (error) {
    res.status(400).json({ error: 'Erro ao criar aparelho' });
  }
});

// Atualizar
app.put(`${API_BASE}/:id`, async (req, res) => {
  try {
    const atualizado = await Aparelho.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!atualizado) return res.status(404).json({ error: 'Aparelho não encontrado' });
    
    const obj = atualizado.toObject();
    obj.id = obj._id;
    res.json(obj);
  } catch (error) {
    res.status(400).json({ error: 'Erro ao atualizar aparelho' });
  }
});

// Deletar
app.delete(`${API_BASE}/:id`, async (req, res) => {
  try {
    const deletado = await Aparelho.findByIdAndDelete(req.params.id);
    if (!deletado) return res.status(404).json({ error: 'Aparelho não encontrado' });
    res.json({ message: 'Aparelho deletado' });
  } catch (error) {
    res.status(400).json({ error: 'Erro ao deletar aparelho' });
  }
});

// Iniciar servidor na porta 8080 (a porta que o seu frontend americamasio.html já tenta se conectar)
const PORT = 8080;
app.listen(PORT, () => {
  console.log(`🚀 Servidor Node.js rodando na porta ${PORT}`);
  console.log(`👉 Endpoint da API: http://localhost:${PORT}${API_BASE}`);
});
