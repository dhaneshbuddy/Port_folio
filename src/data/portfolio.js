export const profile = {
  name: "Dhanesh M",
  role: ".NET Developer / Software Engineer",
  intro: "I build desktop, machine vision and industrial automation software with C# and .NET.",
  email: "muraligomathy08@gmail.com",
  phone: "+91 9344753946",
  linkedin: "https://www.linkedin.com/in/dhaneshmurali2048/",
};

export const skills = {
  "Languages and frameworks": ["C#", ".NET Framework", "ASP.NET MVC", "ADO.NET", "HTML", "CSS", "JavaScript", "Angular", "React JS"],
  "Vision and automation": ["Machine Vision", "Image Processing", "Desktop Apps", "Industrial Automation", "Production Monitoring"],
  "Database and tools": ["SQL Server", "Visual Studio", "VS Code", "GitHub", "Excel Automation"],
};

export const experience = [
  { role: "Junior Software Engineer", org: "Micro Innovation, Chennai", time: "Sep 2025 – Present",
    points: ["Develop and maintain desktop and machine-related applications in C# and .NET.",
      "Work on camera integration, image processing, offset calculation and angle detection.",
      "Build machine monitoring, production tracking, reporting and user management with SQL Server."] },
  { role: "Freelance .NET / Vision System Developer", org: "Freelance", time: "5 months",
    points: ["Developed .NET applications and machine vision solutions for industrial inspection.",
      "Built license generation, validation, tracking and user management."] },
  { role: "B.Tech, Information Technology", org: "Saveetha Engineering College, Chennai", time: "2020 – 2024",
    points: ["CGPA 7.4 / 10"] },
];

export const projects = [
  {
    id: "vision",
    title: "Industrial Vision Inspection System",
    short: "VISION",
    image: "",
    text: "Inspects industrial prints and verifies alignment using camera images, offset calculation and angle detection, with Excel reports.",
    tech: ["C#", ".NET", "OpenCV", "Vision Cameras", "Excel"],
  },
  {
    id: "machine",
    title: "Machine Manager Software",
    short: "MACHINE",
    image: "",
    text: "Monitors machine status and tracks production, with PLC data read and write, AI chat image analysis, configuration, operational control, reporting and user management.",
    tech: ["C#", ".NET", "SQL Server", "WPF / Desktop", "PLC data read and write", "AI chat image analysis"],
  },
  {
    id: "attendance",
    title: "Attendance Management System",
    short: "ATTEND",
    image: "",
    text: "Manages employees, attendance, leave and reports, backed by a database.",
    tech: ["User management", "Reporting", "Database"],
  },
  {
    id: "license",
    title: "License Management",
    short: "LICENSE",
    image: "",
    text: "Freelance application for generating, validating and tracking licenses, software locking and yearly activation, and managing users.",
    tech: [".NET"],
  },
];
