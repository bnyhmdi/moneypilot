import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();
router.use(authenticate);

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

    items.push({
      title: title.trim(),
      link: link.trim(),
      description: cleanDesc,
      pubDate: pubDate.trim(),
      image: image.trim(),
      source: sourceName,
      category: 'ekonomi'
    });
  }
  return items;
}

// Route to get Indonesian Economy News
router.get('/', async (req, res, next) => {
  try {
    const feeds = [
      { name: 'CNBC Indonesia', url: 'https://www.cnbcindonesia.com/news/rss' },
      { name: 'CNBC Market', url: 'https://www.cnbcindonesia.com/market/rss' }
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
            signal: AbortSignal.timeout(6000)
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

export default router;
