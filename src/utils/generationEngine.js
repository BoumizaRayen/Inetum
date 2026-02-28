/**
 * SmartTender AI - Module 3: Document Generation Engine
 * 
 * Objective: Automatically generate proposal-ready content based on selected profile and tender.
 * Logic: Template-based generation dynamically compiling variables into mock structured documents.
 */

/**
 * Generate a Tailored Tech CV
 */
export function generateCV(profile, tenderAnalysis) {
    const { matchedSkills = [], missingSkills = [] } = profile.match || {};
    const targetDomain = tenderAnalysis?.classification?.primary_domain || tenderAnalysis?.domain || null;

    // Emphasize matched skills over general skills in the summary
    const summaryPrefix = matchedSkills.length > 0
        ? `Highly experienced ${profile.title} with proven expertise in ${matchedSkills.slice(0, 3).join(', ')}. `
        : `${profile.title} with a strong background in enterprise solutions. `;

    return {
        type: 'Tech CV',
        title: `${profile.name} — Technical Consultant CV`,
        tenderRef: 'Tender Match Output',
        generatedDate: new Date().toLocaleDateString(),
        sections: [
            {
                title: 'Executive Summary',
                content: `${summaryPrefix} With ${profile.experience} years of experience, ${profile.name.split(' ')[0]} has successfully delivered complex IT modernization projects.${targetDomain ? ` Domain focus: ${targetDomain}.` : ''} This expert specifically matches the tender's core technical requirements.`
            },
            {
                title: 'Skills & Expertise',
                content: profile.skills.map(s => ({
                    name: s,
                    isRelevant: matchedSkills.includes(s.toLowerCase())
                }))
            },
            {
                title: 'Certifications',
                content: profile.certifications && profile.certifications.length > 0
                    ? profile.certifications
                    : ['Standard Internal Validations']
            },
            {
                title: 'Relevant Project Experience',
                content: [
                    `Led enterprise architecture modernization integrating cloud platforms.`,
                    `Designed secure scalable systems adhering to compliance standards like ISO 27001.`,
                    `Managed end-to-end delivery of complex technical infrastructures in agile environments.`
                ]
            },
            {
                title: 'Skill Gap Watchlist',
                content: missingSkills.length > 0
                    ? missingSkills.map((skill) => `Upskill on: ${skill}`)
                    : ['No critical skill gap detected for this tender scope.']
            }
        ]
    };
}

/**
 * Generate an Enterprise Proposal Summary
 */
export function generateProposal(tender, matchedProfiles) {
    const topExperts = matchedProfiles.slice(0, 3);

    return {
        type: 'Proposal',
        title: 'Technical & Commercial Proposal',
        tenderRef: tender.title,
        generatedDate: new Date().toLocaleDateString(),
        sections: [
            {
                title: '1. Executive Summary',
                content: `Inetum Tunisie is pleased to submit this proposal for the "${tender.title}". Leveraging our deep expertise in IT consulting and our nearshore capabilities, we are uniquely positioned to meet the rigorous demands of this project.`
            },
            {
                title: '2. Understanding of Requirements',
                content: `Based on our AI-assisted analysis of the tender parameters, we have identified the core technological requirements and necessary milestones. Our proposed methodology aligns strictly with these parameters to ensure compliance and robust delivery.`
            },
            {
                title: '3. Proposed Expert Team',
                content: topExperts.map(({ profile, match }) => ({
                    name: profile.name,
                    role: profile.title,
                    matchScore: match.totalScore
                }))
            },
            {
                title: '4. Methodology & Quality Assurance',
                content: [
                    'Agile implementation framework aligned with industry best practices.',
                    'Strict compliance with requested security and data protection regulations.',
                    'Continuous monitoring and status reporting via dedicated project management office (PMO).'
                ]
            }
        ]
    };
}

/**
 * Generate an Executive Cover Letter
 */
export function generateCoverLetter(tender) {
    return {
        type: 'Cover Letter',
        title: 'Response Cover Letter',
        tenderRef: tender.title,
        generatedDate: new Date().toLocaleDateString(),
        sections: [
            {
                title: 'Submission Letter',
                content: `Dear Procurement Committee,\n\nPlease find enclosed the technical and commercial response from Inetum Tunisie for the tender "${tender.title}". \n\nOur extensive track record in delivering high-impact technological solutions makes us the ideal partner for your organization. We have carefully reviewed your prerequisites and are confident that our proposed team possesses the exact qualifications—both technical and functional—required to excel in this engagement.\n\nWe remain at your disposal for any further clarifications or oral defense.\n\nSincerely,\nMeriem Gasmi\nInetum Tunisie`
            }
        ]
    };
}

/**
 * Export Document to HTML format structurally
 */
export function documentToHTML(doc) {
    return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>${doc.title}</title>
      <style>
        body { font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 800px; margin: 40px auto; color: #1f2937; line-height: 1.6; }
        h1 { color: #2563eb; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px; }
        h2 { color: #374151; margin-top: 30px; }
        .badge { background: #eff6ff; color: #2563eb; padding: 4px 10px; border-radius: 4px; font-weight: bold; font-size: 12px; margin-right: 10px; }
        .team-member { padding: 10px; border: 1px solid #e5e7eb; border-radius: 6px; margin-bottom: 10px; }
      </style>
    </head>
    <body>
      <div style="margin-bottom: 30px;">
        <span class="badge">${doc.type}</span>
        <span style="color: #6b7280; font-size: 14px;">Ref: ${doc.tenderRef} | Generated: ${doc.generatedDate}</span>
      </div>
      <h1>${doc.title}</h1>
      
      ${doc.sections.map(sec => `
        <h2>${sec.title}</h2>
        ${typeof sec.content === 'string' ? `<p>${sec.content.replace(/\n/g, '<br>')}</p>` : ''}
        
        ${Array.isArray(sec.content) && typeof sec.content[0] === 'string' ?
            `<ul>${sec.content.map(item => `<li>${item}</li>`).join('')}</ul>` : ''
        }

        ${Array.isArray(sec.content) && sec.content[0]?.name && !sec.content[0].role ?
            `<p>${sec.content.map(item => `<strong>${item.name}</strong>`).join(' • ')}</p>` : ''
        }
        
        ${Array.isArray(sec.content) && sec.content[0]?.role ?
            sec.content.map(item => `
            <div class="team-member">
              <strong>${item.name}</strong> — ${item.role} 
              <span style="color: #10b981; float: right;">Score: ${item.matchScore}%</span>
            </div>
          `).join('') : ''
        }
      `).join('')}
      
      <div style="margin-top: 50px; text-align: center; color: #9ca3af; font-size: 12px; border-top: 1px solid #e5e7eb; padding-top: 20px;">
        Generated automatically by SmartTender AI • Inetum Tunisie
      </div>
    </body>
    </html>
  `;
}
