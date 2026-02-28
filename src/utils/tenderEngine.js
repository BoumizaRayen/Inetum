/**
 * SmartTender AI - Module 1: Tender Analysis Engine
 * 
 * Objective: Convert raw tender text into structured information.
 * Features: Term normalization, stopword removal, skill categorization, 
 * synonym detection, role detection, seniority inference, and requirement weighting.
 */

// 1. NLP Dictionaries & Heuristics
const STOP_WORDS = new Set(['the', 'and', 'a', 'an', 'to', 'of', 'in', 'for', 'is', 'on', 'with', 'as', 'by', 'this', 'that', 'are', 'be', 'or', 'will', 'must', 'have']);

export const SKILL_DICTIONARY = {
    Programming: ['javascript', 'python', 'java', 'c#', 'c++', 'typescript', 'go', 'ruby', 'php', 'swift'],
    Cloud: ['aws', 'azure', 'gcp', 'google cloud', 'amazon web services', 'cloud architecture', 'finops'],
    Data: ['sql', 'nosql', 'mongodb', 'postgresql', 'mysql', 'apache spark', 'hadoop', 'kafka', 'data engineering', 'machine learning', 'ai', 'powerbi', 'tableau'],
    DevOps: ['docker', 'kubernetes', 'jenkins', 'gitlab', 'ci/cd', 'terraform', 'ansible', 'devops', 'helm'],
    Frontend: ['react', 'angular', 'vue', 'html', 'css', 'tailwind', 'sass', 'frontend'],
    Backend: ['node.js', 'spring boot', 'django', 'flask', 'express', 'backend', 'rest api', 'graphql', 'microservices']
};

const SYNONYMS = {
    'amazon web services': 'aws',
    'google cloud platform': 'gcp',
    'google cloud': 'gcp',
    'node': 'node.js',
    'reactjs': 'react',
    'react.js': 'react',
    'k8s': 'kubernetes',
    'golang': 'go',
    'ts': 'typescript',
    'js': 'javascript',
    'artificial intelligence': 'ai',
    'ml': 'machine learning',
};

const ROLES = [
    'data engineer', 'devops engineer', 'backend developer', 'frontend developer',
    'fullstack developer', 'full-stack engineer', 'cloud architect', 'project manager',
    'scrum master', 'data scientist', 'security analyst', 'soc analyst'
];

const SENIORITY_INDICATORS = {
    Junior: ['junior', 'entry-level', '1-2 years', '1-3 years'],
    Mid: ['mid-level', 'intermediate', '3-5 years', '4+ years'],
    Senior: ['senior', 'lead', 'expert', 'architect', '5+ years', '7+ years', '10+ years', 'principal']
};

const REQUIRED_INDICATORS = ['must', 'required', 'mandatory', 'essential', 'crucial'];
const NICE_TO_HAVE_INDICATORS = ['nice to have', 'bonus', 'preferred', 'plus', 'optional', 'advantage'];

// 2. Company Profile for Relevance Scoring (Inetum Tunisie Mock)
export const DEFAULT_COMPANY_PROFILE = {
    domains: ['Programming', 'Cloud', 'Data', 'DevOps', 'Frontend', 'Backend'],
    coreSkills: ['java', 'spring boot', 'react', 'angular', 'aws', 'azure', 'docker', 'kubernetes', 'ci/cd', 'agile']
};

// 3. Core Engine Functions
export function cleanText(text) {
    return text.toLowerCase().replace(/[^a-z0-9\s-./]/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Main Analysis Pipeline
 * Takes raw text and returns structured JSON representing extracted features.
 */
export function analyzeTender(text) {
    const normalizedText = cleanText(text);
    const sentences = text.toLowerCase().split(/[.?!]+/).map(s => s.trim()).filter(s => s.length > 10);

    const extractedSkills = extractSkills(normalizedText, sentences);
    const roles = extractRoles(normalizedText);
    const seniority = extractSeniority(normalizedText);
    const relevance = calculateRelevance(extractedSkills);

    return {
        rawLength: text.length,
        roles,
        seniority,
        skills: extractedSkills,
        relevance
    };
}

function extractSkills(normalizedText, sentences) {
    let matchedSkills = [];

    // Flatten dictionary for single-pass searching
    Object.entries(SKILL_DICTIONARY).forEach(([domain, skills]) => {
        skills.forEach(skill => {
            // Check for exact skill match or synonym
            const skillRegex = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
            if (skillRegex.test(normalizedText)) {
                matchedSkills.push(createSkillObject(skill, domain, sentences));
            }
        });
    });

    // Check synonyms too
    Object.entries(SYNONYMS).forEach(([synonym, rootSkill]) => {
        const synRegex = new RegExp(`\\b${synonym.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        if (synRegex.test(normalizedText) && !matchedSkills.find(s => s.name === rootSkill)) {
            // Find the domain for the root skill
            const domain = Object.keys(SKILL_DICTIONARY).find(d => SKILL_DICTIONARY[d].includes(rootSkill)) || 'Other';
            matchedSkills.push(createSkillObject(rootSkill, domain, sentences));
        }
    });

    return matchedSkills.sort((a, b) => (b.weight - a.weight));
}

function createSkillObject(skillName, domain, sentences) {
    // Determine if it's a must-have or nice-to-have based on surrounding context
    let isMustHave = true; // Default to required in IT tenders unless stated otherwise
    let weight = 1.0;

    // Find sentences containing the skill
    const relevantSentences = sentences.filter(s => s.includes(skillName));
    const combinedContext = relevantSentences.join(' ');

    const hasNiceToHave = NICE_TO_HAVE_INDICATORS.some(ind => combinedContext.includes(ind));
    const hasMustHave = REQUIRED_INDICATORS.some(ind => combinedContext.includes(ind));

    if (hasNiceToHave && !hasMustHave) {
        isMustHave = false;
        weight = 0.5;
    } else if (hasMustHave) {
        weight = 2.0; // Heavily weighted if explicitly required
    }

    return {
        name: skillName,
        domain,
        type: isMustHave ? 'must-have' : 'nice-to-have',
        weight
    };
}

function extractRoles(text) {
    return ROLES.filter(role => text.includes(role)).map(role => capitalize(role));
}

function extractSeniority(text) {
    let detected = [];
    Object.entries(SENIORITY_INDICATORS).forEach(([level, indicators]) => {
        if (indicators.some(ind => text.includes(ind))) {
            detected.push(level);
        }
    });
    return detected.length > 0 ? detected[0] : 'Unspecified';
}

function calculateRelevance(extractedSkills) {
    if (extractedSkills.length === 0) return { score: 0, verdict: 'No Match', color: 'gray' };

    let overlapCount = 0;
    extractedSkills.forEach(reqSkill => {
        if (DEFAULT_COMPANY_PROFILE.coreSkills.includes(reqSkill.name)) {
            overlapCount++;
        }
    });

    const percentage = Math.round((overlapCount / extractedSkills.length) * 100);

    let verdict = 'Low Alignment';
    let color = 'rose';

    if (percentage >= 70) {
        verdict = 'Core Expertise Match';
        color = 'emerald';
    } else if (percentage >= 40) {
        verdict = 'Partial Capability';
        color = 'amber';
    }

    return {
        score: percentage,
        matchedCount: overlapCount,
        totalKeywords: extractedSkills.length,
        verdict,
        color
    };
}

function capitalize(str) {
    return str.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}
