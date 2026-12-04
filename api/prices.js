// api/prices.js: runs on Vercel, keeps the API key secret
module.exports = async (req, res) => {
  const key = process.env.G1Uggz1FA0lyjufT4xOfcdiF2BZLHEMUyURSMJ8R;
  if (!key) {
    return res.status(500).json({ error: 'Missing API_NINJAS_KEY' });
  }

  try {
    const headers = { 'X-Api-Key': key };
    const base = 'https://api.api-ninjas.com/v1/metalsprice';
    const [goldRes, silverRes] = await Promise.all([
      fetch(`${base}?metal=gold&currency=INR&unit=gram`, { headers }),
      fetch(`${base}?metal=silver&currency=INR&unit=gram`, { headers })
    ]);
    if (!goldRes.ok || !silverRes.ok) throw new Error('Upstream error');

    const gold = await goldRes.json();
    const silver = await silverRes.json();

    const gold24 = gold.price;             // INR per gram, 24K
    const gold22 = gold24 * (22 / 24);     // 22K is 22/24 of 24K
    const silverGram = silver.price;       // INR per gram

    // Cache for 6 hours to stay within the free plan's request limit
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
