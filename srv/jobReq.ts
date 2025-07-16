import { Service } from "@sap/cds";

const { db } = require('@sap/cds');
const cds = require('@sap/cds');


// async function isMatch(skill_id_1, skill_id_2) {
//     result =  await SELECT.one.from(
//         `Skills.SkillCosineSimilarity(skill_id_1:'${skill_id_1}',skill_id_2:'${skill_id_2}')`
//     );
//     console.log(`Cosine similarity between skills ${skill_id_1} and ${skill_id_2}:`, result.COSINE_SIMILARITY);
//     return result.COSINE_SIMILARITY > 0.7; // Example threshold
// }





export default async (srv: Service): Promise<void> => {

  /**
   * This is the action implementation to trigger the AI APIs to update the
   * relation between jobRequisitions and candidates
   */
  srv.on("updateCandidates", async (): Promise<boolean> => {
    return true;
  });

  srv.on('calculateMatches', async (req)  => {
        console.log('Calculating matches for job requisitions...');
        return `Calculating matches for job requisitions...`;
        // const { JobRequisitions,Candidates,JobRequisitionsSkills } = cds.entities
        // // get skills from db
        // const { Skills,JobRequisitionsMatches,MatchedSkills } = db.entities;
        // //get job requistions id
        // const jobRequisitionId = req.params[0].id;
        // console.log(`Job Requisition ID: ${jobRequisitionId}`);
        // // Fetch job requisition details
        // const jobRequisition = await SELECT.one.from(JobRequisitions).where({ id: jobRequisitionId });
        // console.log(`Job Requisition Details: ${JSON.stringify(jobRequisition)}`);
        // const jobRequisitionSkills = await SELECT.from(JobRequisitionsSkills).where({ jobRequisition: jobRequisitionId });
        // console.log(`Number of skills for job requisition: ${jobRequisitionSkills.length}`);
        // // get jobRequistionSkills details
        // const jobRequisitionSkillsDetails = await SELECT.from(Skills).where({ ID: { in: jobRequisitionSkills.map(s => s.skill_ID) } });
        // // get all candidates
        // const candidates = await SELECT.from('Candidates');
        
        // // number of candidates
        // console.log(`Number of candidates: ${candidates.length}`);
        // // Get required skill IDs for the job requisition
        // const requiredSkillIds = jobRequisitionSkills.map(s => s.skill_ID);
        // // Prepare result array
        // const jobReqMatches = [];
        // for (const candidate of candidates) {
        //     // Fetch candidate skills
        //     const candidateSkills = await SELECT.from('CandidateSkills').where({ candidate_ID: candidate.ID });
        //     // get skill details
            
        //     const candidateSkillIds = candidateSkills.map(cs => cs.skill_ID);
        //     // Find matched skills by calling  isMatch function
        //     const matchedSkillIds = [];
        //     for (const candidateSkillId of candidateSkillIds) {
        //         for (const requiredSkillId of requiredSkillIds) {
        //             if (await isMatch(String(candidateSkillId), String(requiredSkillId))) {
        //                 matchedSkillIds.push(String(candidateSkillId));
        //             }
        //         }
        //     }
        //     //const matchedSkillIds = candidateSkillIds.filter(skillId => requiredSkillIds.includes(skillId));
        //     // Optionally fetch skill details
        //     const matchedSkills = await SELECT.from(Skills).where({ ID: { in: matchedSkillIds } });
        //     console.log(`Matched skills for candidate ${candidate.ID}:`, matchedSkills.length);
        //     // calculate matching score
        //     const matchingScore = requiredSkillIds.length > 0 ? (matchedSkillIds.length / requiredSkillIds.length) * 100 : 0;
        //     console.log(`Matching score for candidate ${candidate.ID}:`, matchingScore);
        //     jobReqMatches.push({
        //         jobRequisitionId: jobRequisitionId,
        //         candidateId: candidate.ID,
        //         matchScore: matchingScore,
        //         matchedSkills:matchedSkills
        //     });
        //     // insert job requisition matches

        // }
        // // Insert jobReqMatches into JobRequisitionsMatches
        // for (const match of jobReqMatches) {
        //     // Insert JobRequisitionsMatches entry
        //     const jobReqMatchResultId = cds.utils.uuid(); // Generate a unique ID for the match
        //     const jobReqMatchResult = await INSERT.into(JobRequisitionsMatches).entries({
        //         ID: jobReqMatchResultId, // Assuming cuid is used for unique IDs
        //         jobRequisition_ID: match.jobRequisitionId,
        //         candidate_ID: match.candidateId,
        //         matchScore: match.matchScore
        //     });
        //     console.log(jobReqMatchResult)

        //     // Insert matched skills for this match
        //     for (const skill of match.matchedSkills) {
        //         await INSERT.into(MatchedSkills).entries({
        //             JobRequisitionsMatches_ID: jobReqMatchResultId,
        //             skill: skill
        //         });
        //     }
        // }

        // return `Hello World`;
         });


}
