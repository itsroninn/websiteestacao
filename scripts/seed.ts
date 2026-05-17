import { config } from "dotenv";
config({ path: ".env.local" });

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const ADMIN_TOKEN = process.env.ADMIN_API_TOKEN;

if (!ADMIN_TOKEN) {
  console.error("ADMIN_API_TOKEN não definido em .env.local");
  process.exit(1);
}

const produtos = [
  // Grãos
  { name: "Arroz Tipo 1 5kg",         slug: "arroz-tipo1-5kg",      description: "Arroz branco tipo 1, pacote 5kg.",              price_cents: 2890,  unit: "un",  category: "Grãos",     stock_quantity: 200, track_stock: true, active: true },
  { name: "Arroz Tipo 1 25kg",        slug: "arroz-tipo1-25kg",     description: "Arroz branco tipo 1, saco 25kg.",               price_cents: 11900, unit: "sc",  category: "Grãos",     stock_quantity: 80,  track_stock: true, active: true },
  { name: "Feijão Carioca 1kg",       slug: "feijao-carioca-1kg",   description: "Feijão carioca tipo 1, pacote 1kg.",            price_cents: 890,   unit: "un",  category: "Grãos",     stock_quantity: 300, track_stock: true, active: true },
  { name: "Feijão Carioca cx 10x1kg", slug: "feijao-cx-10un",       description: "Caixa com 10 pacotes de feijão carioca 1kg.",   price_cents: 7900,  unit: "cx",  category: "Grãos",     stock_quantity: 60,  track_stock: true, active: true },
  // Óleos
  { name: "Óleo de Soja 900ml",       slug: "oleo-soja-900ml",      description: "Óleo de soja refinado, garrafa 900ml.",         price_cents: 790,   unit: "un",  category: "Óleos",     stock_quantity: 150, track_stock: true, active: true },
  { name: "Óleo de Soja cx 12un",     slug: "oleo-soja-cx-12",      description: "Caixa com 12 garrafas de óleo de soja 900ml.",  price_cents: 8700,  unit: "cx",  category: "Óleos",     stock_quantity: 40,  track_stock: true, active: true },
  // Mercearia
  { name: "Açúcar Cristal 5kg",       slug: "acucar-cristal-5kg",   description: "Açúcar cristal especial, pacote 5kg.",          price_cents: 2490,  unit: "un",  category: "Mercearia", stock_quantity: 120, track_stock: true, active: true },
  { name: "Açúcar Cristal 30kg",      slug: "acucar-cristal-30kg",  description: "Açúcar cristal especial, saco 30kg.",           price_cents: 13900, unit: "sc",  category: "Mercearia", stock_quantity: 30,  track_stock: true, active: true },
  { name: "Macarrão Espaguete 500g",  slug: "macarrao-500g",        description: "Macarrão espaguete n°8, pacote 500g.",          price_cents: 390,   unit: "un",  category: "Mercearia", stock_quantity: 400, track_stock: true, active: true },
  { name: "Macarrão cx 20un",         slug: "macarrao-cx-20",       description: "Caixa com 20 pacotes de macarrão 500g.",        price_cents: 6900,  unit: "cx",  category: "Mercearia", stock_quantity: 50,  track_stock: true, active: true },
  // Limpeza
  { name: "Detergente 500ml",         slug: "detergente-500ml",     description: "Detergente neutro, frasco 500ml.",              price_cents: 250,   unit: "un",  category: "Limpeza",   stock_quantity: 300, track_stock: true, active: true },
  { name: "Detergente cx 24un",       slug: "detergente-cx-24",     description: "Caixa com 24 frascos de detergente 500ml.",     price_cents: 5200,  unit: "cx",  category: "Limpeza",   stock_quantity: 40,  track_stock: true, active: true },
  { name: "Sabão em Pó 1kg",          slug: "sabao-po-1kg",         description: "Sabão em pó multiuso, pacote 1kg.",            price_cents: 1290,  unit: "un",  category: "Limpeza",   stock_quantity: 150, track_stock: true, active: true },
  { name: "Sabão em Pó cx 10x1kg",    slug: "sabao-po-cx-10",       description: "Caixa com 10 pacotes de sabão em pó 1kg.",     price_cents: 11900, unit: "cx",  category: "Limpeza",   stock_quantity: 25,  track_stock: true, active: true },
  // Higiene
  { name: "Papel Higiênico 4un",      slug: "papel-hig-4un",        description: "Papel higiênico folha dupla, pacote 4 rolos.",  price_cents: 690,   unit: "pct", category: "Higiene",   stock_quantity: 200, track_stock: true, active: true },
  { name: "Papel Higiênico 16un",     slug: "papel-hig-16un",       description: "Papel higiênico folha dupla, pacote 16 rolos.",price_cents: 2490,  unit: "pct", category: "Higiene",   stock_quantity: 80,  track_stock: true, active: true },
];

async function seed() {
  console.log(`Seeding ${produtos.length} produtos em ${BASE_URL}...\n`);
  for (const p of produtos) {
    const res = await fetch(`${BASE_URL}/api/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${ADMIN_TOKEN}` },
      body: JSON.stringify(p),
    });
    const data = await res.json();
    const preco = `R$ ${(p.price_cents / 100).toFixed(2).padStart(8)}`;
    console.log(res.ok ? `✓ ${p.name.padEnd(32)} ${preco}` : `✗ ${p.name.padEnd(32)} ERRO: ${data.message}`);
  }
  console.log("\nSeed concluído.");
}

seed().catch(console.error);
