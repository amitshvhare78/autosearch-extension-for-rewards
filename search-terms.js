// Database of random search terms for variety
const SEARCH_TERMS = [
  // Technology
  "latest smartphone features",
  "artificial intelligence trends",
  "cloud computing benefits",
  "cybersecurity tips",
  "machine learning basics",
  "quantum computing explained",
  "blockchain technology",
  "5G network advantages",
  "virtual reality applications",
  "edge computing overview",
  
  // Science
  "space exploration news",
  "climate change solutions",
  "renewable energy sources",
  "DNA sequencing technology",
  "particle physics discoveries",
  "ocean conservation efforts",
  "wildlife preservation",
  "astronomical phenomena",
  "geological formations",
  "meteorology basics",
  
  // Health & Fitness
  "healthy eating habits",
  "workout routines for beginners",
  "meditation benefits",
  "sleep hygiene tips",
  "stress management techniques",
  "yoga poses for flexibility",
  "nutrition guide",
  "mental health awareness",
  "cardio exercises",
  "strength training tips",
  
  // Travel
  "best travel destinations",
  "travel photography tips",
  "budget travel hacks",
  "cultural experiences",
  "adventure tourism",
  "eco-friendly travel",
  "solo travel safety",
  "luxury resorts",
  "backpacking essentials",
  "world heritage sites",
  
  // Food & Cooking
  "easy recipes for dinner",
  "baking techniques",
  "international cuisines",
  "meal prep ideas",
  "cooking gadgets review",
  "vegetarian recipes",
  "dessert recipes",
  "grilling techniques",
  "food photography",
  "kitchen organization tips",
  
  // Education
  "online learning platforms",
  "study techniques",
  "educational technology",
  "language learning apps",
  "STEM education",
  "critical thinking skills",
  "time management for students",
  "research methods",
  "academic writing tips",
  "distance learning benefits",
  
  // Business
  "entrepreneurship tips",
  "digital marketing strategies",
  "project management tools",
  "leadership qualities",
  "business analytics",
  "startup funding options",
  "remote work productivity",
  "customer service excellence",
  "brand building strategies",
  "financial planning basics",
  
  // Entertainment
  "movie recommendations",
  "music streaming services",
  "gaming console comparison",
  "book reviews",
  "podcast recommendations",
  "streaming platforms",
  "concert venues",
  "art exhibitions",
  "theater performances",
  "documentary films",
  
  // Sports
  "fitness tracker comparison",
  "sports nutrition guide",
  "Olympic events history",
  "football tactics",
  "basketball training",
  "tennis techniques",
  "swimming benefits",
  "cycling routes",
  "marathon training",
  "extreme sports",
  
  // Hobbies
  "photography tips for beginners",
  "gardening techniques",
  "painting tutorials",
  "woodworking projects",
  "knitting patterns",
  "model building",
  "stamp collecting",
  "bird watching guide",
  "astronomy hobby",
  "DIY home projects",
  
  // General Knowledge
  "world history timeline",
  "famous inventors",
  "geographic wonders",
  "cultural traditions",
  "architectural styles",
  "philosophical concepts",
  "economic theories",
  "political systems",
  "social movements",
  "environmental issues"
];

// Function to get a random search term
function getRandomSearchTerm() {
  const randomIndex = Math.floor(Math.random() * SEARCH_TERMS.length);
  return SEARCH_TERMS[randomIndex];
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SEARCH_TERMS, getRandomSearchTerm };
}