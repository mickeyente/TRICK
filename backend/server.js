require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const { createClient } = require("@supabase/supabase-js");

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseAdmin = supabaseUrl && supabaseServiceRoleKey
  ? createClient(supabaseUrl, supabaseServiceRoleKey)
  : null;

const coverBucket = process.env.SUPABASE_COVER_BUCKET || "covers";
const beatBucket = process.env.SUPABASE_BEAT_BUCKET || "beats";
const coverFolder = process.env.SUPABASE_COVER_FOLDER || "covers";
const beatFolder = process.env.SUPABASE_BEAT_FOLDER || "beats";
const deleteBeatPassword = process.env.DELETE_BEAT_PASSWORD || "MICKEYSTRICK_DELETE_2026";

// Middleware
app.use(cors());
app.use(express.json());

function sanitizeName(fileName) {
  return String(fileName || "file")
    .replace(/\s+/g, "-")
    .replace(/[^a-zA-Z0-9._-]/g, "");
}

async function uploadFileToBucket(bucketName, folderName, file) {
  if (!supabaseAdmin) {
    throw new Error("Supabase admin client is not configured on the backend.");
  }

  const stamp = Date.now();
  const path = `${folderName}/${stamp}-${sanitizeName(file.originalname)}`;
  const { error } = await supabaseAdmin.storage
    .from(bucketName)
    .upload(path, file.buffer, {
      contentType: file.mimetype,
      upsert: false
    });

  if (error) {
    throw new Error(`${bucketName} upload failed: ${error.message}`);
  }

  const { data } = supabaseAdmin.storage.from(bucketName).getPublicUrl(path);
  return data.publicUrl;
}

app.post("/api/beats/upload", upload.fields([
  { name: "cover", maxCount: 1 },
  { name: "beat", maxCount: 1 }
]), async (req, res) => {
  if (!supabaseAdmin) {
    return res.status(500).json({
      error: "Backend Supabase credentials are missing. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env."
    });
  }

  const beatId = String(req.body.beatId || "").trim();
  const title = String(req.body.title || "").trim();
  const bpm = req.body.bpm === undefined || req.body.bpm === "" ? null : Number(req.body.bpm);
  const keyValue = String(req.body.key || "").trim();
  const genre = String(req.body.genre || "").trim();
  const price = String(req.body.price || "").trim();
  const featured = String(req.body.featured || "false").toLowerCase() === "true";

  const coverFile = req.files?.cover?.[0];
  const beatFile = req.files?.beat?.[0];

  if (!title || !genre || !price) {
    return res.status(400).json({ error: "Missing required beat fields." });
  }

  if (!beatId && (!coverFile || !beatFile)) {
    return res.status(400).json({ error: "New uploads require both cover and beat files." });
  }

  try {
    let coverUrl = "";
    let previewUrl = "";

    if (coverFile) {
      coverUrl = await uploadFileToBucket(coverBucket, coverFolder, coverFile);
    }

    if (beatFile) {
      previewUrl = await uploadFileToBucket(beatBucket, beatFolder, beatFile);
    }

    const payload = {
      title,
      bpm,
      key: keyValue || null,
      genre,
      price,
      featured
    };

    if (coverUrl) {
      payload.cover_url = coverUrl;
    }

    if (previewUrl) {
      payload.preview_url = previewUrl;
    }

    let query;
    if (beatId) {
      query = supabaseAdmin.from("beats").update(payload).eq("id", beatId).select().single();
    } else {
      query = supabaseAdmin
        .from("beats")
        .insert([{ ...payload, plays: 0, downloads: 0, buy_clicks: 0 }])
        .select()
        .single();
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Beat save failed: ${error.message}`);
    }

    return res.json({
      message: beatId ? "Beat updated successfully." : "Beat uploaded successfully.",
      beat: data,
      coverUrl,
      previewUrl,
      buckets: {
        coverBucket,
        beatBucket
      }
    });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Upload failed." });
  }
});

app.get("/api/beats", async (req, res) => {
  if (!supabaseAdmin) {
    return res.status(500).json({
      error: "Backend Supabase credentials are missing."
    });
  }

  try {
    let { data, error } = await supabaseAdmin
      .from("beats")
      .select("*")
      .order("created_at", { ascending: false });

    if (error && String(error.message || "").toLowerCase().includes("created_at")) {
      const retry = await supabaseAdmin.from("beats").select("*");
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      throw new Error(error.message);
    }

    return res.json({ beats: data || [] });
  } catch (error) {
    return res.status(500).json({ error: `Could not load beats: ${error.message}` });
  }
});

app.delete("/api/beats/:id", async (req, res) => {
  if (!supabaseAdmin) {
    return res.status(500).json({
      error: "Backend Supabase credentials are missing."
    });
  }

  const beatId = String(req.params.id || "").trim();
  const suppliedPassword = String(req.body.deletePassword || req.query.deletePassword || "").trim();

  if (!beatId) {
    return res.status(400).json({ error: "Beat ID is required." });
  }

  if (!suppliedPassword || suppliedPassword !== deleteBeatPassword) {
    return res.status(401).json({ error: "Delete password is required and incorrect." });
  }

  try {
    const { data, error } = await supabaseAdmin
      .from("beats")
      .delete()
      .eq("id", beatId)
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return res.json({
      message: "Beat deleted successfully.",
      beat: data
    });
  } catch (error) {
    return res.status(500).json({ error: `Could not delete beat: ${error.message}` });
  }
});

// Test Route
app.get("/", (req, res) => {
  res.send("MICKEYSTRICK backend live with Supabase 🎶");
});

// Port Logic
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`=========================================`);
  console.log(`🚀 Server is running on Port: ${PORT}`);

  if (supabaseAdmin) {
    console.log(`✅ Supabase admin client detected. Cover bucket: ${coverBucket}. Beat bucket: ${beatBucket}.`);
  } else {
    console.log("ℹ️ Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env to enable server-side uploads.");
  }
  console.log(`=========================================`);
});