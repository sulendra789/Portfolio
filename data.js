/**
 * Indu Bhushan — Portfolio Data Seed
 * -----------------------------------
 * This file holds the default CV-based content for the portfolio.
 * When you add new items in the website's "Add New" section, they are saved
 * automatically in your browser (localStorage).
 *
 * To make your future additions permanent for all visitors (e.g., on GitHub Pages
 * or Netlify), click "Export data.js" inside the Add section and replace this file.
 */

window.DEFAULT_PORTFOLIO_DATA = {
  profile: {
    name: "Indu Bhushan",
    role: "Aspiring Digital Marketer",
    tagline: "Diploma in CSE Student · Fresher",
    summary:
      "I am an aspiring Digital Marketer passionate about building brands, creating impactful digital experiences, and helping businesses grow in the online world.",
    location: "Mughalsarai, Chandauli, U.P., India",
    phone: "+91 77529 72178",
    phoneRaw: "+917752972178",
    email: "sulendrakumar488@gmail.com",
    gitLabel: "sulendra789",
    gitUrl: "https://github.com/sulendra789",
    linkedinLabel: "Indu Bhushan",
    linkedinUrl: "",
    avatar: "assets/profile.png",
    cvUrl: "assets/Indu-Bhushan-CV.pdf",
    availability: "Open to Internships & Entry-Level Roles"
  },

  education: [
    {
      id: "edu-1",
      institution: "Ambition Institute of Technology",
      degree: "Diploma in Computer Science and Engineering",
      period: "2025 – 2028",
      location: "U.P., India",
      description:
        "Pursuing a diploma focused on computer science fundamentals, web development, Python programming, and relational databases."
    }
  ],

  experiences: [
    {
      id: "exp-1",
      role: "Volunteer — Research & Development",
      organization: "Techpath Research and Development",
      type: "Volunteer",
      period: "1+ Year",
      description:
        "Participated in technology-related learning and development activities for over one year, supporting projects and assisting with technical tasks.",
      highlights: [
        "Supported collaborative technology projects and hands-on learning activities",
        "Assisted team members with day-to-day technical tasks and problem solving"
      ],
      link: ""
    }
  ],

  skills: [
    // Digital Marketing & Growth
    { id: "sk-1", name: "Digital Marketing", category: "Marketing", level: "Core Focus" },
    { id: "sk-2", name: "Paid Advertisement", category: "Marketing", level: "Proficient" },
    { id: "sk-3", name: "Product Promotion", category: "Marketing", level: "Proficient" },
    { id: "sk-4", name: "Marketing Strategy", category: "Marketing", level: "Proficient" },
    { id: "sk-5", name: "Content Marketing", category: "Marketing", level: "Proficient" },
    { id: "sk-6", name: "Social Media", category: "Marketing", level: "Proficient" },
    { id: "sk-7", name: "Sales", category: "Marketing", level: "Intermediate" },

    // Computer & Technical Skills
    { id: "sk-8", name: "HTML", category: "Technical", level: "Proficient" },
    { id: "sk-9", name: "CSS", category: "Technical", level: "Proficient" },
    { id: "sk-10", name: "JavaScript", category: "Technical", level: "Intermediate" },
    { id: "sk-11", name: "Python", category: "Technical", level: "Intermediate" },
    { id: "sk-12", name: "MySQL", category: "Technical", level: "Intermediate" },

    // Languages
    { id: "sk-13", name: "English", category: "Languages", level: "Professional" },
    { id: "sk-14", name: "Hindi", category: "Languages", level: "Native" }
  ],

  // Future additions — populate via the website's "Add New" section
  projects: [],
  certifications: [],
  achievements: [],
  posts: [],
  customSections: []
};
