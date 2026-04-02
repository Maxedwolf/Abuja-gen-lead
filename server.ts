import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "LeadGen Abuja API is running" });
  });

  // Mock Scraper Route (In a real app, this would use Google Places API)
  app.post("/api/scrape", async (req, res) => {
    const { query, city } = req.body;
    console.log(`Scraping for ${query} in ${city}`);
    
    // Simulate scraping delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Return mock leads
    const mockLeads = [
      { business_name: `${query} 1`, category: query, city: city, rating: 4.2, status: 'found', phone: '+234 801 234 5678' },
      { business_name: `${query} 2`, category: query, city: city, rating: 3.8, status: 'found', phone: '+234 802 345 6789' },
      { business_name: `${query} 3`, category: query, city: city, rating: 4.5, status: 'found', phone: '+234 803 456 7890' },
    ];
    
    res.json({ leads: mockLeads });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
