import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dns from "dns";
import { promisify } from "util";
import validator from "validator";
import disposableDomains from "disposable-email-domains";
import pLimit from "p-limit";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const resolveMx = promisify(dns.resolveMx);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // API routes
  app.post("/api/validate-email", async (req, res) => {
    const { email } = req.body;

    if (!email || typeof email !== 'string') {
      return res.status(400).json({ error: "Email is required" });
    }

    const result = await validateSingleEmail(email.trim());
    res.json(result);
  });

  app.post("/api/validate-bulk", async (req, res) => {
    const { emails } = req.body;

    if (!emails || !Array.isArray(emails)) {
      return res.status(400).json({ error: "Emails array is required" });
    }

    // Increased limit to 5000
    const MAX_BULK = 5000;
    const limitedEmails = emails.slice(0, MAX_BULK);
    
    // Use p-limit to avoid overwhelming DNS resolver
    const limit = pLimit(30); // 30 concurrent DNS lookups
    
    const results = await Promise.all(
      limitedEmails.map(email => 
        limit(() => validateSingleEmail(email.trim()))
      )
    );
    
    res.json({
      results,
      total: emails.length,
      processed: limitedEmails.length,
      limitReached: emails.length > MAX_BULK
    });
  });

  async function validateSingleEmail(email: string) {
    const domain = email.split('@')[1];
    const result = {
      email,
      status: "invalid",
      reason: "",
      details: {
        syntax: false,
        dns: false,
        disposable: false,
        role: false,
      }
    };

    // 1. Syntax Check
    if (!validator.isEmail(email)) {
      result.reason = "Invalid syntax";
      return result;
    }
    result.details.syntax = true;

    // 2. Role Check
    const rolePrefixes = [
      'admin', 'info', 'support', 'sales', 'contact', 'webmaster', 'postmaster',
      'billing', 'help', 'jobs', 'marketing', 'newsletter', 'no-reply', 'noreply',
      'office', 'reception', 'service', 'team', 'tech'
    ];
    const prefix = email.split('@')[0].toLowerCase();
    result.details.role = rolePrefixes.includes(prefix);

    // 3. Disposable Check
    result.details.disposable = disposableDomains.includes(domain?.toLowerCase());

    // 4. DNS Check
    if (domain) {
      try {
        const mxRecords = await resolveMx(domain);
        if (mxRecords && mxRecords.length > 0) {
          result.details.dns = true;
        } else {
          result.reason = "No MX records found";
        }
      } catch (err) {
        result.reason = "Domain does not exist or has no mail server";
      }
    }

    // Final Status
    if (result.details.syntax && result.details.dns) {
      if (result.details.disposable) {
        result.status = "risky";
        result.reason = "Disposable email address";
      } else if (result.details.role) {
        result.status = "risky";
        result.reason = "Role-based email address";
      } else {
        result.status = "valid";
      }
    }

    return result;
  }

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
