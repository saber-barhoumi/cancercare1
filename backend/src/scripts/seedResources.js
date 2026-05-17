import { connectDatabase } from '../config/db.js';
import { Resource } from '../models/Resource.js';
import { User } from '../models/User.js';

await connectDatabase();

const admin = await User.findOne({ role: 'admin' });
const adminId = admin ? admin._id : null;

const resources = [
  // NUTRITION
  {
    title: 'Guide de Nutrition pendant la Chimiothérapie',
    category: 'nutrition',
    type: 'article',
    summary: 'Conseils pratiques pour maintenir une bonne alimentation pendant le traitement.',
    content: 'Une alimentation équilibrée est cruciale pour aider votre corps à récupérer...',
    coverUrl: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=800&auto=format&fit=crop',
    createdBy: adminId
  },
  {
    title: 'Recettes Anti-Cancer : Smoothie Vert',
    category: 'nutrition',
    type: 'video',
    summary: 'Apprenez à préparer un smoothie riche en antioxydants.',
    url: 'https://www.youtube.com/watch?v=cGtQwxdCPbQ',
    coverUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&auto=format&fit=crop',
    createdBy: adminId
  },
  {
    title: 'Les bienfaits du régime Méditerranéen',
    category: 'nutrition',
    type: 'article',
    summary: 'Pourquoi le régime méditerranéen est recommandé en oncologie.',
    content: 'Le régime méditerranéen, riche en fruits, légumes et graisses saines...',
    coverUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&auto=format&fit=crop',
    createdBy: adminId
  },

  // TREATMENT
  {
    title: 'Comprendre l\'Immunothérapie',
    category: 'treatment',
    type: 'article',
    summary: 'Comment ce nouveau traitement révolutionne la prise en charge du cancer.',
    content: 'L\'immunothérapie utilise le système immunitaire du patient pour combattre les cellules cancéreuses...',
    coverUrl: 'https://images.unsplash.com/photo-1579152123223-2a5a5aee158?w=800&auto=format&fit=crop',
    createdBy: adminId
  },
  {
    title: 'La Radiothérapie : À quoi s\'attendre ?',
    category: 'treatment',
    type: 'video',
    summary: 'Une vidéo explicative sur le déroulement des séances de radiothérapie.',
    url: 'https://www.youtube.com/watch?v=wWTbPmGJGyw',
    coverUrl: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?w=800&auto=format&fit=crop',
    createdBy: adminId
  },
  {
    title: 'Gérer les effets secondaires de la Chimiothérapie',
    category: 'treatment',
    type: 'article',
    summary: 'Astuces pour soulager les nausées et la fatigue au quotidien.',
    content: 'La fatigue est l\'effet secondaire le plus fréquent. Il est important de...',
    coverUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=800&auto=format&fit=crop',
    createdBy: adminId
  },

  // PREVENTION
  {
    title: 'L\'importance du dépistage précoce',
    category: 'prevention',
    type: 'article',
    summary: 'Pourquoi un diagnostic rapide peut sauver des vies.',
    content: 'Le dépistage permet de détecter des anomalies avant l\'apparition des symptômes...',
    coverUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&auto=format&fit=crop',
    createdBy: adminId
  },
  {
    title: 'Tabac et Cancer : Les risques réels',
    category: 'prevention',
    type: 'video',
    summary: 'Chiffres clés et conseils pour arrêter de fumer.',
    url: 'https://www.youtube.com/watch?v=SEQTAiz0R5Q',
    coverUrl: 'https://images.unsplash.com/photo-1527137342181-19aab11a8ee8?w=800&auto=format&fit=crop',
    createdBy: adminId
  },

  // PSYCHOLOGY
  {
    title: 'Méditation et Pleine Conscience',
    category: 'psychology',
    type: 'video',
    summary: 'Séance guidée pour réduire le stress lié à la maladie.',
    url: 'https://www.youtube.com/watch?v=cGtQwxdCPbQ',
    coverUrl: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=800&auto=format&fit=crop',
    createdBy: adminId
  },
  {
    title: 'Comment parler de sa maladie à ses enfants ?',
    category: 'psychology',
    type: 'article',
    summary: 'Conseils de psychologues pour aborder le sujet en famille.',
    content: 'Il est souvent difficile d\'expliquer la maladie aux enfants. La franchise est la clé...',
    coverUrl: 'https://images.unsplash.com/photo-1536640712257-2a2d8fd84951?w=800&auto=format&fit=crop',
    createdBy: adminId
  },
  {
    title: 'Rejoindre un groupe de parole',
    category: 'psychology',
    type: 'article',
    summary: 'L\'importance de ne pas rester seul face au diagnostic.',
    content: 'Partager son expérience avec d\'autres patients permet de se sentir soutenu...',
    coverUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&auto=format&fit=crop',
    createdBy: adminId
  }
];

try {
  await Resource.deleteMany({});
  await Resource.insertMany(resources);
  console.log('✅ Base de ressources initialisée avec succès !');
} catch (error) {
  console.error('❌ Erreur lors du seeding des ressources:', error);
}

process.exit(0);
