import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const response = await fetch('https://www.cnbcindonesia.com/market/rss', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch RSS feed: ${response.statusText}`);
    }

    const xmlText = await response.text();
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
      
      // Extract image URL from description HTML or other tags if present
      let image = '';
      const imgInDesc = description.match(/src="([\s\S]*?)"/);
      if (imgInDesc) {
        image = imgInDesc[1];
      }
      
      // Clean up HTML tags from description
      const cleanDesc = description.replace(/<[^>]*>/g, '').trim();
      
      items.push({
        title: title.trim(),
        link: link.trim(),
        description: cleanDesc,
        pubDate: pubDate.trim(),
        image: image.trim(),
        source: 'CNBC Indonesia'
      });
    }

    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

export default router;
