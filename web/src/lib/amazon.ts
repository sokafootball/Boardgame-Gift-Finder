export function buildAmazonItSearchUrl(query: string): string {
  const q = query.trim();
  const params = new URLSearchParams({
    k: `${q} gioco da tavolo`,
  });
  return `https://www.amazon.it/s?${params.toString()}`;
}

export function bggGameUrl(id: number): string {
  return `https://boardgamegeek.com/boardgame/${id}`;
}
