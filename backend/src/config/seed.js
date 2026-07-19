import pool from './db.js';

const universities = [
  { name: "Lovely Professional University (LPU)", city: "Phagwara", state: "Punjab", domain: "lpu.in" },
  { name: "SOA University", city: "Bhubaneswar", state: "Odisha", domain: "soa.ac.in" },
  { name: "Chandigarh University (CU)", city: "Mohali", state: "Punjab", domain: "cumail.in" },
  { name: "KIIT University", city: "Bhubaneswar", state: "Odisha", domain: "kiit.ac.in" },
  { name: "VIT Vellore", city: "Vellore", state: "Tamil Nadu", domain: "vit.ac.in" },
  { name: "Amity University", city: "Noida", state: "Uttar Pradesh", domain: "amity.edu" },
  { name: "SRM University", city: "Chennai", state: "Tamil Nadu", domain: "srmist.edu.in" },
  { name: "Manipal University", city: "Manipal", state: "Karnataka", domain: "manipal.edu" },
  { name: "Delhi University", city: "New Delhi", state: "Delhi", domain: "du.ac.in" },
  { name: "IIT Delhi", city: "New Delhi", state: "Delhi", domain: "iitd.ac.in" },
  { name: "IIT Bombay", city: "Mumbai", state: "Maharashtra", domain: "iitb.ac.in" },
  { name: "IIT Kharagpur", city: "Kharagpur", state: "West Bengal", domain: "iitkgp.ac.in" },
  { name: "IIT Kanpur", city: "Kanpur", state: "Uttar Pradesh", domain: "iitk.ac.in" },
  { name: "IIT Madras", city: "Chennai", state: "Tamil Nadu", domain: "iitm.ac.in" },
  { name: "IIT Roorkee", city: "Roorkee", state: "Uttarakhand", domain: "iitr.ac.in" },
  { name: "NIT Trichy", city: "Trichy", state: "Tamil Nadu", domain: "nitt.edu" },
  { name: "NIT Rourkela", city: "Rourkela", state: "Odisha", domain: "nitrkl.ac.in" },
  { name: "NIT Warangal", city: "Warangal", state: "Telangana", domain: "nitw.ac.in" },
  { name: "Jadavpur University", city: "Kolkata", state: "West Bengal", domain: "jadavpuruniversity.in" },
  { name: "Anna University", city: "Chennai", state: "Tamil Nadu", domain: "annauniv.edu" },
  { name: "Jamia Millia Islamia", city: "New Delhi", state: "Delhi", domain: "jmi.ac.in" },
  { name: "Aligarh Muslim University", city: "Aligarh", state: "Uttar Pradesh", domain: "amu.ac.in" },
  { name: "Osmania University", city: "Hyderabad", state: "Telangana", domain: "osmania.ac.in" },
  { name: "Panjab University", city: "Chandigarh", state: "Chandigarh", domain: "puchd.ac.in" },
  { name: "Christ University", city: "Bengaluru", state: "Karnataka", domain: "christuniversity.in" },
  { name: "BHU", city: "Varanasi", state: "Uttar Pradesh", domain: "bhu.ac.in" },
  { name: "Calcutta University", city: "Kolkata", state: "West Bengal", domain: "caluniv.ac.in" },
  { name: "Presidency University", city: "Kolkata", state: "West Bengal", domain: "presiuniv.ac.in" },
  { name: "University of Hyderabad", city: "Hyderabad", state: "Telangana", domain: "uohyd.ac.in" },
  { name: "BITS Pilani", city: "Pilani", state: "Rajasthan", domain: "bits-pilani.ac.in" },
  { name: "IIIT Hyderabad", city: "Hyderabad", state: "Telangana", domain: "iiit.ac.in" },
  { name: "IIIT Bangalore", city: "Bengaluru", state: "Karnataka", domain: "iiitb.ac.in" },
  { name: "Visva Bharati University", city: "Santiniketan", state: "West Bengal", domain: "visvabharati.ac.in" },
  { name: "Utkal University", city: "Bhubaneswar", state: "Odisha", domain: "utkaluniversity.ac.in" },
  { name: "Ravenshaw University", city: "Cuttack", state: "Odisha", domain: "ravenshawuniversity.ac.in" },
  { name: "Berhampur University", city: "Berhampur", state: "Odisha", domain: "buodisha.edu.in" }
];

const categories = [
  { name: "Textbooks", icon: "menu_book" },
  { name: "Electronics", icon: "devices" },
  { name: "Housing", icon: "home" },
  { name: "Cycles", icon: "pedal_bike" },
  { name: "Notes", icon: "description" },
  { name: "Lab Gear", icon: "science" },
  { name: "Sports", icon: "sports_basketball" },
  { name: "Dorm Decor", icon: "bed" },
  { name: "Others", icon: "category" }
];

export const seedDatabase = async () => {
  try {
    console.log('Seeding universities...');
    for (const uni of universities) {
      await pool.query(
        `INSERT INTO universities (name, city, state, domain, status) 
         VALUES (?, ?, ?, ?, 'active') 
         ON DUPLICATE KEY UPDATE city=VALUES(city), state=VALUES(state), domain=VALUES(domain)`,
        [uni.name, uni.city, uni.state, uni.domain]
      );
    }
    console.log('Universities seeded successfully.');

    console.log('Seeding categories...');
    for (const cat of categories) {
      await pool.query(
        `INSERT INTO categories (name, icon, status) 
         VALUES (?, ?, 'active') 
         ON DUPLICATE KEY UPDATE icon=VALUES(icon)`,
        [cat.name, cat.icon]
      );
    }
    console.log('Categories seeded successfully.');
  } catch (error) {
    console.error('Seeding database failed:', error);
  }
};

// If run directly:
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  (async () => {
    await seedDatabase();
    process.exit(0);
  })();
}
