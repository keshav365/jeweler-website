// api/prices.js: runs on Vercel, keeps the API key secret
module.exports = async (req, res) => {
  const key = process.env.G1Uggz1FA0lyjufT4xOfcdiF2BZLHEMUyURSMJ8R;
  if (!key) {
    return res.status(500).json({ error: 'Missing GOLD_API_KEY' });
  }

  try {
    const headers = { 'x-access-token': key, 'Content-Type': 'application/json' };
    const [goldRes, silverRes] = await Promise.all([
      fetch('https://www.goldapi.io/api/XAU/INR', { headers }),
      fetch('https://www.goldapi.io/api/XAG/INR', { headers })
    ]);
    if (!goldRes.ok || !silverRes.ok) throw new Error('Upstream error');

    const gold = await goldRes.json();
    const silver = await silverRes.json();

    // Prices are per troy ounce; convert to grams (1 troy oz = 31.1035 g)
    const GRAMS_PER_OUNCE = 31.1035;
    const gold24 = gold.price / GRAMS_PER_OUNCE;
    const gold22 = gold24 * (22 / 24);
    const silverGram = silver.price / GRAMS_PER_OUNCE;

    // Cache for 6 hours so the free plan's request limit isn't used up
    res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate');
    res.status(200).json({
      updated: new Date().toISOString(),
      gold: {
        k24: { perGram: gold24, perTenGram: gold24 * 10 },
        k22: { perGram: gold22, perTenGram: gold22 * 10 }
      },
      silver: { perGram: silverGram, perTenGram: silverGram * 10 }
    });
  } catch (err) {
    res.status(502).json({ error: 'Could not load rates' });
  }
};
