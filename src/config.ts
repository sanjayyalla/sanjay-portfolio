export const siteConfig = {
  name: "Sanjay Yalla",
  title: "Backend Software Engineer",
  description: "Explore Sanjay Yalla’s backend engineering work across financial APIs, distributed data pipelines, and Java microservices.",
  accentColor: "#2453a8",
  social: {
    email: "sanjay.yalla.connect@gmail.com",
    linkedin: "https://www.linkedin.com/in/sanjayyalla/",
    github: "https://github.com/sanjayyalla",
    twitter: "",
  },
  aboutMe: "I’m a software engineer in Hyderabad. At Jocata, I build Python APIs for financial applications and work on the pipelines that move data between systems. I enjoy the questions that surface after an API call succeeds. How do we process the next batch efficiently? How does the workflow recover when a step fails?",
  skills: ["Python", "FastAPI", "Java", "Spring Boot", "Apache Kafka", "Apache NiFi", "PostgreSQL", "ClickHouse", "MySQL"],
  projects: [
    {
      name: "Loan Origination System",
      description: "A loan application moves through onboarding, verification, and processing. I designed REST APIs around those stages and used a layered architecture to keep the business rules separate from persistence.",
      link: "https://github.com/sanjayyalla/los-system",
      skills: ["Java", "Spring Boot", "Hibernate", "PostgreSQL"],
    },
    {
      name: "Order Management System",
      description: "I split an e-commerce backend into services for authentication, products, orders, payments, shipping, and coupons. Secure REST APIs connect the steps from product selection to fulfillment.",
      link: "https://github.com/sanjayyalla/e-commerce",
      skills: ["Java", "Spring Boot", "Hibernate", "MySQL"],
    },
  ],
  experience: [{
    company: "Jocata Financial Advisory Services",
    title: "Associate Software Engineer",
    dateRange: "Aug 2025 – Present · Hyderabad",
    bullets: [
      "Develop secure REST APIs with Python and FastAPI for financial applications.",
      "Build distributed data workflows with Apache Kafka and NiFi, using batch and asynchronous processing.",
      "Optimize SQL queries across PostgreSQL and ClickHouse for transactional and analytical workloads.",
    ],
  }],
  education: [{
    school: "Sasi Institute of Technology & Engineering",
    degree: "B.Tech. in Information Technology",
    dateRange: "2021 – 2025",
    achievements: ["CGPA 8.8", "Java Full Stack Certification, Wipro TalentNext", "Python certification, Cisco Networking Academy"],
  }],
};
