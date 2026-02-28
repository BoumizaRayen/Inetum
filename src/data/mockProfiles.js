/**
 * SmartTender AI - Sample Expert Profiles
 * 
 * Mock database of expert consultants used for CV matching.
 * Each profile contains skills, experience, certifications,
 * and availability information.
 */

const sampleProfiles = [
    {
        id: 'EXP-001',
        name: 'Sarah Ben Ali',
        title: 'Senior Cloud Architect',
        department: 'Cloud & Infrastructure',
        avatar: '👩‍💻',
        experience: 12,
        location: 'Tunis, Tunisia',
        availability: 'Available',
        hourlyRate: 95,
        skills: [
            'AWS', 'Azure', 'Google Cloud', 'Kubernetes', 'Docker',
            'Terraform', 'CI/CD', 'Microservices', 'DevOps',
            'Cloud Security', 'Linux', 'Python'
        ],
        certifications: [
            'AWS Solutions Architect Professional',
            'Azure Solutions Architect Expert',
            'Certified Kubernetes Administrator'
        ],
        bio: 'Experienced cloud architect with 12+ years designing scalable infrastructure solutions for enterprise clients across EMEA. Specialized in multi-cloud strategies and cloud-native transformations.',
        languages: ['French', 'Arabic', 'English'],
        projects: 28,
        successRate: 96
    },
    {
        id: 'EXP-002',
        name: 'Mohamed Karim Dridi',
        title: 'Lead Data Scientist',
        department: 'Data & AI',
        avatar: '👨‍🔬',
        experience: 8,
        location: 'Tunis, Tunisia',
        availability: 'Available',
        hourlyRate: 110,
        skills: [
            'Python', 'Machine Learning', 'Deep Learning', 'NLP',
            'TensorFlow', 'PyTorch', 'SQL', 'Data Analytics',
            'Computer Vision', 'MLOps', 'Statistics', 'R'
        ],
        certifications: [
            'Google Professional ML Engineer',
            'AWS Machine Learning Specialty',
            'TensorFlow Developer Certificate'
        ],
        bio: 'Data scientist leading AI/ML initiatives for large-scale enterprise projects. Expert in NLP, predictive modeling, and deploying production ML pipelines.',
        languages: ['French', 'Arabic', 'English'],
        projects: 19,
        successRate: 94
    },
    {
        id: 'EXP-003',
        name: 'Amira Hakim',
        title: 'Full-Stack Developer',
        department: 'Software Engineering',
        avatar: '👩‍🎨',
        experience: 6,
        location: 'Sfax, Tunisia',
        availability: 'Partially Available',
        hourlyRate: 75,
        skills: [
            'React', 'Node.js', 'TypeScript', 'PostgreSQL', 'MongoDB',
            'GraphQL', 'REST API', 'Docker', 'Git', 'Agile',
            'JavaScript', 'HTML/CSS'
        ],
        certifications: [
            'AWS Developer Associate',
            'MongoDB Certified Developer'
        ],
        bio: 'Full-stack developer passionate about building performant web applications. Experienced in React ecosystems and Node.js microservices.',
        languages: ['French', 'Arabic', 'English', 'German'],
        projects: 15,
        successRate: 92
    },
    {
        id: 'EXP-004',
        name: 'Yassine Bouazizi',
        title: 'Cybersecurity Consultant',
        department: 'Security',
        avatar: '🛡️',
        experience: 10,
        location: 'Tunis, Tunisia',
        availability: 'Available',
        hourlyRate: 120,
        skills: [
            'Cybersecurity', 'Penetration Testing', 'SIEM', 'SOC',
            'Cloud Security', 'ISO 27001', 'GDPR', 'Risk Assessment',
            'Firewall', 'Network Security', 'Incident Response', 'Python'
        ],
        certifications: [
            'CISSP', 'CEH',
            'CompTIA Security+',
            'ISO 27001 Lead Auditor'
        ],
        bio: 'Cybersecurity expert with extensive experience in security auditing, penetration testing, and compliance frameworks for financial and government institutions.',
        languages: ['French', 'Arabic', 'English'],
        projects: 34,
        successRate: 98
    },
    {
        id: 'EXP-005',
        name: 'Nadia Mansouri',
        title: 'Project Manager & Scrum Master',
        department: 'Project Management',
        avatar: '📊',
        experience: 9,
        location: 'Tunis, Tunisia',
        availability: 'Available',
        hourlyRate: 85,
        skills: [
            'Agile', 'Scrum', 'PRINCE2', 'Project Management',
            'Risk Management', 'Stakeholder Management', 'JIRA',
            'Confluence', 'Budget Management', 'Team Leadership',
            'Change Management', 'Communication'
        ],
        certifications: [
            'PMP',
            'Certified Scrum Master (CSM)',
            'PRINCE2 Practitioner',
            'SAFe Agilist'
        ],
        bio: 'Experienced project manager certified in multiple methodologies. Proven track record delivering complex IT transformation programs on time and within budget.',
        languages: ['French', 'Arabic', 'English', 'Italian'],
        projects: 42,
        successRate: 95
    },
    {
        id: 'EXP-006',
        name: 'Rami Trabelsi',
        title: 'SAP Functional Consultant',
        department: 'Enterprise Solutions',
        avatar: '⚙️',
        experience: 11,
        location: 'Tunis, Tunisia',
        availability: 'Unavailable',
        hourlyRate: 105,
        skills: [
            'SAP S/4HANA', 'SAP FI/CO', 'SAP MM', 'SAP SD',
            'ERP', 'Business Process Reengineering', 'ABAP',
            'Data Migration', 'Integration', 'Reporting',
            'Change Management', 'Training'
        ],
        certifications: [
            'SAP S/4HANA Certified',
            'SAP FI/CO Certified',
            'ITIL Foundation'
        ],
        bio: 'SAP functional consultant specialized in S/4HANA implementations and ERP transformations for manufacturing and distribution companies.',
        languages: ['French', 'Arabic', 'English'],
        projects: 23,
        successRate: 91
    }
];

export default sampleProfiles;
