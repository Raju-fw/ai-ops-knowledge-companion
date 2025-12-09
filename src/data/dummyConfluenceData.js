export const dummyConfluenceData = [
  {
    id: 1,
    title: "Cloudflare Major Outage – Customer Impact & RCA",
    space: "NOC",
    tags: ["outage", "latency", "portal down"],
    content: "A major Cloudflare outage caused portal inaccessibility, API failures, increased latency, and login errors. Mitigation included routing fallback and cache bypass.",
    lastUpdated: "2024-12-08",
    url: "#"
  },
  {
    id: 2,
    title: "Login Failure – Troubleshooting SOP",
    space: "Support",
    tags: ["login", "authentication", "customer issues"],
    content: "Login failures occur due to auth service degradation, DB latency, or expired tokens. Steps: validate token service, restart auth pods, confirm DB health.",
    lastUpdated: "2024-12-07",
    url: "#"
  },
  {
    id: 3,
    title: "502 Gateway Error – Runbook",
    space: "Platform",
    tags: ["502", "gateway", "backend", "health check"],
    content: "502 errors result from backend health check failures. Validate service logs, pod readiness, restart impacted microservices.",
    lastUpdated: "2024-12-06",
    url: "#"
  },
  {
    id: 4,
    title: "Kafka Consumer Lag – RCA Summary",
    space: "SRE",
    tags: ["kafka", "consumer lag", "queue"],
    content: "Consumer lag is caused by high throughput, slow consumers, or partition imbalance. Suggested steps: scaling consumer groups, checking partition health.",
    lastUpdated: "2024-12-05",
    url: "#"
  },
  {
    id: 5,
    title: "DB Timeout – Resolution Steps",
    space: "Infra",
    tags: ["db timeout", "database", "latency"],
    content: "DB timeouts occur from connection pool saturation or long-running queries. Solution: increase pool, kill slow queries, optimize heavy traffic routes.",
    lastUpdated: "2024-12-04",
    url: "#"
  }
];

export const searchDummyConfluence = (query) => {
  if (!query || query.trim() === '') {
    return [];
  }

  const queryLower = query.toLowerCase().trim();
  const searchWords = queryLower.split(/\s+/).filter(word => word.length > 0);

  return dummyConfluenceData.filter(item => {
    const titleLower = item.title.toLowerCase();
    const contentLower = item.content.toLowerCase();
    const spaceLower = item.space.toLowerCase();
    const tagsLower = item.tags.map(tag => tag.toLowerCase());
    
    // Check if any search word matches
    return searchWords.some(word => 
      titleLower.includes(word) ||
      contentLower.includes(word) ||
      spaceLower.includes(word) ||
      tagsLower.some(tag => tag.includes(word))
    );
  });
};

export const highlightText = (text, query) => {
  if (!query || !text) return text;
  
  const words = query.toLowerCase().split(/\s+/).filter(w => w.length > 0);
  let result = text;
  
  words.forEach(word => {
    const regex = new RegExp(`(${word})`, 'gi');
    result = result.replace(regex, '<mark>$1</mark>');
  });
  
  return result;
};
