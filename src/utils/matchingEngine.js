/**
 * SmartTender AI - Module 2: Profile Matching Engine
 * 
 * Objective: Identify and rank the best internal expert profiles for a given tender.
 * Logic: Weighted scoring algorithm (0.7 Skill + 0.2 Exp + 0.1 Cert)
 */

/**
 * Normalizes years of experience against required seniority
 * Returns an experience score out of 100
 */
function calculateExperienceScore(profileExp, requiredSeniority) {
    const targetExp = {
        'Junior': 1.5,
        'Mid': 4,
        'Senior': 7,
        'Unspecified': 4 // default target
    }[requiredSeniority] || 4;

    if (profileExp >= targetExp) return 100;

    // Scale down if less experience than required, down to min 20%
    const ratio = (profileExp / targetExp) * 100;
    return Math.max(20, Math.round(ratio));
}

/**
 * Calculates a certification bonus score out of 100
 */
function calculateCertificationScore(profileCerts) {
    if (!profileCerts || profileCerts.length === 0) return 0;
    // Let's say 3 certifications gives a 100% score for this category
    const score = Math.min((profileCerts.length / 3) * 100, 100);
    return Math.round(score);
}

/**
 * Main Profile Matching Logic
 * 
 * @param {Array} profiles - Array of mock profiles
 * @param {Object} tenderAnalysis - The JSON output from tenderEngine (skills, seniority, roles)
 */
export function rankProfiles(profiles, tenderAnalysis) {
    const { skills: requiredSkills, seniority: requiredSeniority } = tenderAnalysis;

    if (!requiredSkills || requiredSkills.length === 0) return [];

    const matched = profiles.map(profile => {
        // 1. Skill Overlap Score (Weight: 0.7)
        let totalSkillWeight = 0;
        let earnedSkillWeight = 0;
        let missingSkills = [];
        let matchedSkills = [];

        requiredSkills.forEach(reqSkill => {
            totalSkillWeight += reqSkill.weight;

            const profileHasSkill = profile.skills.some(ps => ps.toLowerCase() === reqSkill.name.toLowerCase());
            if (profileHasSkill) {
                earnedSkillWeight += reqSkill.weight;
                matchedSkills.push(reqSkill.name);
            } else {
                if (reqSkill.type === 'must-have') missingSkills.push(reqSkill.name);
            }
        });

        const skillScore = totalSkillWeight > 0 ? Math.round((earnedSkillWeight / totalSkillWeight) * 100) : 0;

        // 2. Experience Score (Weight: 0.2)
        const expScore = calculateExperienceScore(profile.experience, requiredSeniority);

        // 3. Certification Bonus (Weight: 0.1)
        const certScore = calculateCertificationScore(profile.certifications);

        // Final Weighted Score: final_score = 0.7 * skill_score + 0.2 * experience_score + 0.1 * certification_bonus
        const finalScore = Math.round((0.7 * skillScore) + (0.2 * expScore) + (0.1 * certScore));

        // Generate explainability metadata
        let explanationBadges = [];
        if (finalScore >= 80) explanationBadges.push({ text: 'Top Match', color: 'emerald' });
        if (expScore === 100 && requiredSeniority === 'Senior') explanationBadges.push({ text: 'Validated Seniority', color: 'cyan' });
        if (skillScore >= 90) explanationBadges.push({ text: 'Strong Core Skills', color: 'primary' });
        if (profile.title && tenderAnalysis.roles.some(r => r.toLowerCase() === profile.title.toLowerCase())) {
            explanationBadges.push({ text: 'Role Match', color: 'amber' });
        }

        return {
            profile,
            match: {
                totalScore: finalScore,
                skillScore,
                expScore,
                certScore,
                availScore: 100, // Kept for UI compatibility, although ignored in strict formula
                matchedSkills,
                missingSkills,
                badges: explanationBadges
            }
        };
    });

    return matched.sort((a, b) => b.match.totalScore - a.match.totalScore);
}

// Kept for UI compatibility to wrap old calls
export function extractSkillsFromText() {
    // We'll let tenderEngine handle this directly now, but for legacy support in UI:
    return [];
}
