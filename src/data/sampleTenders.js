/**
 * SmartTender AI - Sample Tender Documents
 * 
 * Mock tender opportunities used for demonstration.
 * Each tender has metadata and full-text description
 * that the AI engine can analyze.
 */

const sampleTenders = [
    {
        id: 'TND-2026-001',
        title: 'Cloud Infrastructure Migration & Modernization',
        organization: 'Ministry of Digital Affairs',
        sector: 'Government',
        deadline: '2026-03-15',
        budget: '€450,000 - €600,000',
        status: 'Open',
        priority: 'High',
        publishDate: '2026-02-20',
        region: 'Tunisia',
        description: `The Ministry of Digital Affairs is seeking proposals for a comprehensive cloud infrastructure migration and modernization project. The selected vendor shall migrate existing on-premises infrastructure to a hybrid cloud environment.

Key Requirements:
- Migration of 50+ applications to cloud-native architecture
- Design and implement a multi-cloud strategy (AWS and Azure)
- Kubernetes orchestration for containerized workloads
- CI/CD pipeline implementation for automated deployments
- Cloud security assessment and implementation of security controls
- DevOps best practices and infrastructure as code using Terraform
- 24/7 monitoring and incident response setup
- Staff training and knowledge transfer program
- Project management using Agile methodology

Required Qualifications:
- Minimum 5 years experience in cloud migration projects
- AWS and Azure certified architects
- Experience with Kubernetes and Docker in production
- ISO 27001 compliance knowledge
- French and Arabic language capabilities
- Local presence in Tunisia required`
    },
    {
        id: 'TND-2026-002',
        title: 'AI-Powered Customer Analytics Platform',
        organization: 'National Bank of Tunisia',
        sector: 'Banking & Finance',
        deadline: '2026-04-01',
        budget: '€300,000 - €500,000',
        status: 'Open',
        priority: 'High',
        publishDate: '2026-02-18',
        region: 'Tunisia',
        description: `National Bank of Tunisia invites proposals for developing an AI-powered customer analytics platform to enhance customer insights and predictive capabilities.

Key Requirements:
- Machine Learning models for customer segmentation
- Predictive analytics for churn prevention
- Natural Language Processing for customer feedback analysis
- Real-time data analytics dashboard
- Integration with existing CRM and core banking systems
- Data warehouse design and ETL pipelines
- Python and TensorFlow/PyTorch based solutions
- GDPR and local data privacy compliance
- Statistical modeling and reporting capabilities

Required Qualifications:
- Proven experience in banking/finance AI projects
- Data science team with ML engineering capabilities
- Experience with large-scale data processing
- Security clearance for financial data handling
- French language mandatory`
    },
    {
        id: 'TND-2026-003',
        title: 'Enterprise ERP System Implementation',
        organization: 'Tunisian Automotive Group',
        sector: 'Manufacturing',
        deadline: '2026-03-30',
        budget: '€800,000 - €1,200,000',
        status: 'Open',
        priority: 'Medium',
        publishDate: '2026-02-15',
        region: 'Tunisia',
        description: `Tunisian Automotive Group is looking for a qualified systems integrator to implement an enterprise ERP solution across its manufacturing and distribution operations.

Key Requirements:
- SAP S/4HANA implementation covering FI/CO, MM, SD, PP modules
- Business process reengineering and optimization
- Data migration from legacy systems
- Integration with existing MES and PLM systems
- Custom ABAP development for specific business processes
- User training program for 500+ end users
- Change management and adoption strategy
- Post-go-live support for 12 months
- Project management with PRINCE2 methodology

Required Qualifications:
- SAP Gold Partner or equivalent certification
- Minimum 3 similar ERP implementations in manufacturing
- Certified SAP consultants (FI/CO, MM, SD)
- ITIL certified support team
- Local office in Tunisia`
    },
    {
        id: 'TND-2026-004',
        title: 'Cybersecurity Assessment & SOC Deployment',
        organization: 'Tunisie Telecom',
        sector: 'Telecommunications',
        deadline: '2026-03-20',
        budget: '€200,000 - €350,000',
        status: 'Open',
        priority: 'Critical',
        publishDate: '2026-02-22',
        region: 'Tunisia',
        description: `Tunisie Telecom requires a comprehensive cybersecurity assessment and the deployment of a Security Operations Center (SOC) to strengthen its security posture.

Key Requirements:
- Full penetration testing across all public-facing assets
- Vulnerability assessment and risk analysis
- SIEM solution deployment and configuration
- 24/7 SOC operations setup and staffing plan
- Incident response procedures and playbooks
- ISO 27001 gap analysis and remediation roadmap
- Network security architecture review
- Cloud security assessment for hybrid infrastructure
- Security awareness training for staff
- GDPR compliance assessment

Required Qualifications:
- CISSP and CEH certified consultants
- ISO 27001 Lead Auditor certification
- Experience with telecom sector security
- Proven SOC deployment experience
- Security clearance required`
    }
];

export default sampleTenders;
