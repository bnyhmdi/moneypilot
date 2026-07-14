import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();
router.use(authenticate);

const cryptoKeywords = ['kripto', 'crypto', 'bitcoin', 'btc', 'ethereum', 'eth', 'solana', 'doge', 'binance', 'blockchain', 'token', 'koin', 'halving', 'altcoin'];
const goldKeywords = ['emas', 'gold', 'antam', 'logam mulia', 'xau', 'komoditas'];
const stockKeywords = ['saham', 'ihsg', 'emiten', 'ipo', 'dividen', 'dividend', 'bursa', 'idx', 'nasdaq', 'wall street', 'nyse', 'asasing', 'trading'];

function parseFeed(xmlText: string, sourceName: string) {
  const items: any[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;

  while ((match = itemRegex.exec(xmlText)) !== null) {
    const itemContent = match[1];
    
    const title = itemContent.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/)?.[1] || 
                  itemContent.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '';
                  
    const link = itemContent.match(/<link>([\s\S]*?)<\/link>/)?.[1] || '';
    
    const description = itemContent.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/)?.[1] || 
                        itemContent.match(/<description>([\s\S]*?)<\/description>/)?.[1] || '';
                        
    const pubDate = itemContent.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] || '';
    
    let image = '';
    const imgInDesc = description.match(/src="([\s\S]*?)"/);
    if (imgInDesc) {
      image = imgInDesc[1];
    }
    
    const mediaContent = itemContent.match(/<media:content[^>]*url="([\s\S]*?)"/);
    if (mediaContent && !image) {
      image = mediaContent[1];
    }
    const enclosure = itemContent.match(/<enclosure[^>]*url="([\s\S]*?)"/);
    if (enclosure && !image) {
      image = enclosure[1];
    }
    
    const cleanDesc = description.replace(/<[^>]*>/g, '').trim();
    
    // Categorize
    const textToSearch = (title + ' ' + cleanDesc).toLowerCase();
    let category = 'pasar';
    if (cryptoKeywords.some(kw => textToSearch.includes(kw)) || sourceName.toLowerCase().includes('cointelegraph')) {
      category = 'crypto';
    } else if (goldKeywords.some(kw => textToSearch.includes(kw))) {
      category = 'gold';
    } else if (stockKeywords.some(kw => textToSearch.includes(kw))) {
      category = 'saham';
    }

    items.push({
      title: title.trim(),
      link: link.trim(),
      description: cleanDesc,
      pubDate: pubDate.trim(),
      image: image.trim(),
      source: sourceName,
      category
    });
  }
  return items;
}

// Route to get categorized financial news
router.get('/', async (req, res, next) => {
  try {
    const feeds = [
      { name: 'CNBC Market', url: 'https://www.cnbcindonesia.com/market/rss' },
      { name: 'CNBC Tech', url: 'https://www.cnbcindonesia.com/tech/rss' },
      { name: 'Cointelegraph', url: 'https://cointelegraph.com/rss' }
    ];

    let allItems: any[] = [];
    
    // Fetch all feeds in parallel with error handling
    await Promise.all(
      feeds.map(async (feed) => {
        try {
          const response = await fetch(feed.url, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            },
            signal: AbortSignal.timeout(5000) // 5s timeout
          });

          if (response.ok) {
            const xmlText = await response.text();
            const items = parseFeed(xmlText, feed.name);
            allItems = allItems.concat(items);
          }
        } catch (err) {
          console.error(`Failed to fetch feed ${feed.name}:`, err);
        }
      })
    );

    // Deduplicate items based on title or link
    const seen = new Set();
    const uniqueItems = allItems.filter(item => {
      const key = item.link || item.title;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    // Sort by publication date descending
    uniqueItems.sort((a, b) => {
      return new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime();
    });

    res.json({ success: true, data: uniqueItems });
  } catch (err) {
    next(err);
  }
});

// Route to get real-time price tickers (IHSG and USD/IDR only)
router.get('/ticker', async (req, res, next) => {
  try {
    const symbols = ['^JKSE', 'IDR=X'];
    const rawData: any = {};

    await Promise.all(
      symbols.map(async (symbol) => {
        try {
          const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=1d`;
          const response = await fetch(url, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            },
            signal: AbortSignal.timeout(4000)
          });
          if (response.ok) {
            const json = await response.json() as any;
            const result = json.chart?.result?.[0];
            if (result && result.meta) {
              rawData[symbol] = result.meta;
            }
          }
        } catch (err) {
          console.error(`Failed to fetch ticker for ${symbol}:`, err);
        }
      })
    );

    const formattedTickers: any[] = [];

    // Helper to push ticker
    const addTicker = (key: string, name: string) => {
      const data = rawData[key];
      if (!data) return;

      const price = data.regularMarketPrice;
      const prevClose = data.chartPreviousClose || price;
      const currency = data.currency;

      const change = price - prevClose;
      const changePercent = prevClose > 0 ? (change / prevClose) * 100 : 0;

      formattedTickers.push({
        symbol: data.symbol,
        name,
        currency,
        price,
        change,
        changePercent
      });
    };

    addTicker('^JKSE', 'IHSG');
    addTicker('IDR=X', 'USD/IDR');

    res.json({ success: true, data: formattedTickers });
  } catch (err) {
    next(err);
  }
});

// Route to get historical chart data from Yahoo Finance
router.get('/chart', async (req, res, next) => {
  try {
    const symbol = (req.query.symbol as string) || '^JKSE';
    const range = (req.query.range as string) || '1d';
    
    // Map user friendly ranges to yahoo interval
    let interval = '15m';
    if (range === '5d') interval = '1h';
    else if (range === '1mo') interval = '1d';
    else if (range === '6mo') interval = '1d';
    else if (range === '1y') interval = '1wk';

    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
      signal: AbortSignal.timeout(6000)
    });

    if (!response.ok) {
      throw new Error(`Yahoo Finance API responded with status ${response.status}`);
    }

    const json = await response.json() as any;
    const result = json.chart?.result?.[0];
    if (!result) {
      return res.json({ success: true, data: [] });
    }

    const timestamps = result.timestamp || [];
    const closes = result.indicators?.quote?.[0]?.close || [];
    const points = closes
      .map((close: any, idx: number) => ({
        time: timestamps[idx],
        value: close
      }))
      .filter((p: any) => p.value !== null && p.value !== undefined);

    res.json({ success: true, data: points });
  } catch (err) {
    next(err);
  }
});

export default router;
