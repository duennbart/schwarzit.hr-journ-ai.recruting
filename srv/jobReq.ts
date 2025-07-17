import cds from '@sap/cds';
import { Service } from "@sap/cds";
import { OrchestrationClient } from "@sap-ai-sdk/orchestration";
const {
  JobRequisitions,
  Skills,
  Candidates,
  CandidateSkills,
  JobRequisitionsSkills,
  JobRequisitionsMatches,
  MatchedSkills,
} = cds.entities;

import { JobRequisition, Candidate, Skill } from "#cds-models/skill/matching";

const { db } = require('@sap/cds');


async function isMatch(
  skill_id_1: String,
  skill_id_2: String
): Promise<{ isMatch: boolean; similarityScore: number }> {
  const result = await SELECT.one.from(
    `jobReqService.SkillCosineSimilarity(skill_id_1:'${skill_id_1}',skill_id_2:'${skill_id_2}')`
  );
  console.log(
    `Cosine similarity between skills ${skill_id_1} and ${skill_id_2}:`,
    result.COSINE_SIMILARITY
  );
  return {isMatch: result.COSINE_SIMILARITY > 0.7 ? true : false, similarityScore: result.COSINE_SIMILARITY}; // Example threshold
}

export default async (srv: Service): Promise<void> => {
  /**
   * This is the action implementation to trigger the AI APIs to update the
   * relation between jobRequisitions and candidates
   */
  srv.on("updateCandidates", async (): Promise<boolean> => {
    try {
      //Clean Up before run
      await DELETE.from(Skills);
      await DELETE.from(JobRequisitionsSkills);
      await DELETE.from(CandidateSkills);

      const jobRequisitions = await SELECT.from(JobRequisition);
      const candidates = await SELECT.from(Candidate);
      const jobRequesitionSkills = [];
      const candidateSkills = [];

      for (const jobRequisitionObj of jobRequisitions) {
        const descriptionString = jobRequisitionObj.description as string;
        const extractedJobReqSkillsResponse = await extractSkillsWithLLM(
          descriptionString
        );

        const { existingSkills, nonExistingSkills } = await separateExistingAndNonExistingSkills(extractedJobReqSkillsResponse.skills);

        if (nonExistingSkills.length > 0) {
          const jobReqSkillsArray = generateSkillsArray(
            nonExistingSkills,
            jobRequisitionObj,
            "jobReq"
          );

          const jobReqSkillsInsertResult = await INSERT.into(Skills).entries(
            jobReqSkillsArray
          );
          const jobReqSkillsInsertIDs = [...jobReqSkillsInsertResult];
          jobRequesitionSkills.push({
            JobRequisition_ID: jobRequisitionObj.ID,
            jobReqSkillsInsertIDs: jobReqSkillsInsertIDs,
          });
        }

        if (existingSkills.length > 0) {
          const nmSkillArray = generateNMSkillsArray(existingSkills, jobRequisitionObj, "jobReq");
          await INSERT.into(JobRequisitionsSkills).entries(nmSkillArray);
        }
      }

      for (const candidatesObj of candidates) {
        const cvString = candidatesObj.cv as string;
        const extractedCandidateSkillsResponse = await extractSkillsWithLLM(
          cvString
        );

        const { existingSkills, nonExistingSkills } = await separateExistingAndNonExistingSkills(extractedCandidateSkillsResponse.skills);

        if (nonExistingSkills.length > 0) {
          const candidateSkillsArray = generateSkillsArray(
            nonExistingSkills,
            candidatesObj,
            "candidate"
          );

          const candidateSkillsInsertResult = await INSERT.into(Skills).entries(
            candidateSkillsArray
          );
          const candidateSkillsInsertIDs = [...candidateSkillsInsertResult];
          candidateSkills.push({
            candidate_ID: candidatesObj.ID,
            candidateSkillsInsertIDs: candidateSkillsInsertIDs,
          });
        }

        if (existingSkills.length > 0) {
          const nmSkillArray = generateNMSkillsArray(existingSkills, candidatesObj, "candidate");
          await INSERT.into(CandidateSkills).entries(nmSkillArray);
        }
      }

      console.log("### start matching process ###");
      await matchCandidatesJobRequisition();

      console.log();
    } catch (error) {
      console.error(error);
    }

    return true;
  });

  srv.on("calculateMatches", async (req) => {
    console.log("Calculating matches for job requisitions...");

    const { JobRequisitions, Candidates, JobRequisitionsSkills } = cds.entities;
    // get skills from db
    const { Skills, JobRequisitionsMatches, MatchedSkills } = db.entities;
    //get job requistions id
    const jobRequisitionId = req.params[0].ID;
    console.log(`Job Requisition ID: ${jobRequisitionId}`);
    // Fetch job requisition details
    const jobRequisition = await SELECT.one
      .from(JobRequisitions)
      .where({ ID: jobRequisitionId });
    console.log(`Job Requisition Details: ${JSON.stringify(jobRequisition)}`);
    const jobRequisitionSkills = await SELECT.from(JobRequisitionsSkills).where(
      { jobRequisition: jobRequisitionId }
    );
    console.log(
      `Number of skills for job requisition: ${jobRequisitionSkills.length}`
    );
    // get jobRequistionSkills details
    const jobRequisitionSkillsDetails = await SELECT.from(Skills).where({
      ID: {
        in: jobRequisitionSkills.map((s: { skill_ID: any }) => s.skill_ID),
      },
    });
    // get all candidates
    const candidates = await SELECT.from("Candidates");

    // number of candidates
    console.log(`Number of candidates: ${candidates.length}`);
    // Get required skill IDs for the job requisition
    const requiredSkillIds = jobRequisitionSkills.map(
      (s: { skill_ID: any }) => s.skill_ID
    );
    // Prepare result array
    const jobReqMatches = [];
    for (const candidate of candidates) {
      // Fetch candidate skills
      const candidateSkills = await SELECT.from("CandidateSkills").where({
        candidate_ID: candidate.ID,
      });
      // get skill details

      const candidateSkillIds = candidateSkills.map(
        (cs: { skill_ID: any }) => cs.skill_ID
      );
      // Find matched skills by calling  isMatch function
      const matchedSkillIds = [];
      for (const candidateSkillId of candidateSkillIds) {
        for (const requiredSkillId of requiredSkillIds) {
          if (
            await isMatch(String(candidateSkillId), String(requiredSkillId))
          ) {
            matchedSkillIds.push(String(candidateSkillId));
          }
        }
      }
      //const matchedSkillIds = candidateSkillIds.filter(skillId => requiredSkillIds.includes(skillId));
      // Optionally fetch skill details
      const matchedSkills = await SELECT.from(Skills).where({
        ID: { in: matchedSkillIds },
      });
      console.log(
        `Matched skills for candidate ${candidate.ID}:`,
        matchedSkills.length
      );
      // calculate matching score
      const matchingScore =
        requiredSkillIds.length > 0
          ? (matchedSkillIds.length / requiredSkillIds.length) * 100
          : 0;
      console.log(
        `Matching score for candidate ${candidate.ID}:`,
        matchingScore
      );
      jobReqMatches.push({
        jobRequisitionId: jobRequisitionId,
        candidateId: candidate.ID,
        matchScore: matchingScore,
        matchedSkills: matchedSkills,
      });
      // insert job requisition matches
    }
    // Insert jobReqMatches into JobRequisitionsMatches
    for (const match of jobReqMatches) {
      // Insert JobRequisitionsMatches entry
      const jobReqMatchResultId = cds.utils.uuid(); // Generate a unique ID for the match
      const jobReqMatchResult = await INSERT.into(
        JobRequisitionsMatches
      ).entries({
        ID: jobReqMatchResultId, // Assuming cuid is used for unique IDs
        jobRequisition_ID: match.jobRequisitionId,
        candidate_ID: match.candidateId,
        matchScore: match.matchScore,
      });
      console.log(jobReqMatchResult);

      // Insert matched skills for this match
      for (const skill of match.matchedSkills) {
        await INSERT.into(MatchedSkills).entries({
          JobRequisitionsMatches_ID: jobReqMatchResultId,
          skill: skill,
        });
      }
    }

    // return `Hello World`;
  });

  async function matchCandidatesJobRequisition() {
    await DELETE.from(JobRequisitionsMatches);
    console.log("Calculating matches for job requisitions...");

    const jobRequisitions = await SELECT.from(JobRequisition);

    for (const jobRequisition of jobRequisitions) {
      console.log(`Job Requisition Details: ${JSON.stringify(jobRequisition)}`);
      const jobRequisitionSkills = await SELECT.from(JobRequisitionsSkills).where(
        { jobRequisition: jobRequisition.ID }
      );
      console.log(
        `Number of skills for job requisition: ${jobRequisitionSkills.length}`
      );
      // get jobRequistionSkills details
      const jobRequisitionSkillsDetails = await SELECT.from(Skills).where({
        ID: {
          in: jobRequisitionSkills.map((s: { skill_ID: any }) => s.skill_ID),
        },
      });
      // get all candidates
      const candidates = await SELECT.from("Candidates");

      // number of candidates
      console.log(`Number of candidates: ${candidates.length}`);
      // Get required skill IDs for the job requisition
      const requiredSkillIds = jobRequisitionSkills.map(
        (s: { skill_ID: any }) => s.skill_ID
      );
      // Prepare result array
      const jobReqMatches = [];
      for (const candidate of candidates) {
        // Fetch candidate skills
        const candidateSkills = await SELECT.from("CandidateSkills").where({
          candidate_ID: candidate.ID,
        });
        // get skill details

        const candidateSkillIds = candidateSkills.map(
          (cs: { skill_ID: any }) => cs.skill_ID
        );
        // Find matched skills by calling  isMatch function
        const matchedSkillIds = [];
        const matchedSkillObjs = [];
        for (const candidateSkillId of candidateSkillIds) {
          for (const requiredSkillId of requiredSkillIds) {
            const isMatchResult = await isMatch(String(candidateSkillId), String(requiredSkillId));
            if (
              isMatchResult.isMatch
            ) {
              matchedSkillIds.push(String(candidateSkillId));
              matchedSkillObjs.push({skill_ID: String(candidateSkillId), similarityScore: isMatchResult.similarityScore});
            }
          }
        }
        //const matchedSkillIds = candidateSkillIds.filter(skillId => requiredSkillIds.includes(skillId));
        // Optionally fetch skill details
        const matchedSkills = await SELECT.from(Skills).where({
          ID: { in: matchedSkillIds },
        });
        console.log(
          `Matched skills for candidate ${candidate.ID}:`,
          matchedSkills.length
        );
        // calculate matching score
        const matchingScore =
          requiredSkillIds.length > 0
            ? Math.min((matchedSkillIds.length / requiredSkillIds.length),1) * 100
            : 0;
        console.log(
          `Matching score for candidate ${candidate.ID}:`,
          matchingScore
        );
        jobReqMatches.push({
          jobRequisitionId: jobRequisition.ID,
          candidateId: candidate.ID,
          matchScore: matchingScore,
          matchedSkills: matchedSkillObjs,
        });
        // insert job requisition matches
      }
      // Insert jobReqMatches into JobRequisitionsMatches
      for (const match of jobReqMatches) {
        // Insert JobRequisitionsMatches entry
        const jobReqMatchResultId = cds.utils.uuid(); // Generate a unique ID for the match
        const jobReqMatchResult = await INSERT.into(
          JobRequisitionsMatches
        ).entries({
          ID: jobReqMatchResultId, // Assuming cuid is used for unique IDs
          jobRequisition_ID: match.jobRequisitionId,
          candidate_ID: match.candidateId,
          matchScore: match.matchScore,
        });
        console.log(jobReqMatchResult);

        // Insert matched skills for this match
        for (const skill of match.matchedSkills) {
          await INSERT.into(MatchedSkills).entries({
            JobRequisitionsMatches_ID: jobReqMatchResultId,
            skill: {ID: skill.skill_ID},
            similarityScore: skill.similarityScore
          });
        }
      }

    }

    // return `Hello World`;
  }

  async function extractSkillsWithLLM(descr: string) {
    const orchestrationClient = new OrchestrationClient({
      llm: {
        model_name: "gemini-2.5-flash",
      },
      templating: {
        template: [
          {
            role: "system",
            content:
              "You are a helpful AI Assistant to extract job skills which describe professional qualities related to European Skills, Competences, Qualifications and Occupations (ESCO)",
          },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "skills",
            strict: true,
            schema: {
              type: "object",
              properties: {
                skills: {
                  type: "array",
                  items: {
                    type: "string",
                    description: "A keyword of a skill.",
                  },
                },
              },
              required: ["skills"],
            },
          },
        },
      },
    });

    //const Descr = 'Store Associates provide our customers with the shopping experience that Lidl is famed for in 30 countries. You won’t just be a stocker or a cashier; you will be involved in every part of the store’s operations. This includes stocking, cleaning, bakery operations, non-food merchandising, and more. Our most successful Store Associates thrive in a fast-paced environment and are open-minded to different ways of doing business. They know that open communication and feedback are integral to professional development. Most of all, they are passionate about our core business: providing our customers with high-quality, low-price, and hassle-free shopping. Your responsibilities will include unpacking stock as deliveries arrive in the store, maintaining a quick pace, and providing excellent customer service, not only at the registers but throughout the store by helping customers with questions and locating items for them. You will ensure that the entire store is clean and organized throughout your shift, from the parking lot to the sales floor, to the breakroom and warehouse. Furthermore, you will expand your knowledge of our business by learning and completing tasks in our bakery, produce area, and weekly promotional set-up. Clear communication with management and colleagues to complete tasks as needed and being a strong team player are also expected. You must be 18 years or older, have the ability to lift, move, carry, or slide products over 50 pounds, and be able to reach above your head to heights greater than 10 inches. Additionally, the flexibility to start an early shift at 5 am or finish a late shift at 11 pm, including weekends, is required. A positive attitude in the face of changing priorities, a friendly communication style with your team and customers, and the drive to work hard in a fast-paced environment are further prerequisites. At Lidl, we know that in order for our people to do their best, they must be at their best. That’s why, as a company, we offer one of the most generous benefits packages in the industry. All our Lidl employees, regardless of hourly status, are eligible to receive the following benefits: a starting pay of $16.00 per hour, medical, prescription, dental, and vision coverage, Paid Time Off (PTO) to use for sickness or vacation, dedicated training plans to ensure you are set up for success, a 401k Plan with a 5% company match, and Voluntary Term Life insurance.';

    const response = await orchestrationClient.chatCompletion({
      messages: [
        {
          role: "user",
          content:
            "Please extract keywords from the following description of a job or candidate to describe professional skills: {{?Req}}?.",
        },
      ],
      inputParams: { Req: descr },
    });
    const content = response.getContent() as string;
    const skillsArray = JSON.parse(content);

    console.log(response.getContent());
    console.log(response.getFinishReason());
    console.log(JSON.stringify(response.getTokenUsage()));

    return skillsArray;
  }

  function generateSkillsArray(
    extractedSkills: Array<string>,
    targetObj: JobRequisition | Candidate,
    target: string
  ) {
    const skillsArray = [];
    for (const extractedSkillString of extractedSkills) {
      let skillObj;

      switch (target) {
        case "jobReq":
          skillObj = {
            name: extractedSkillString,
            jobRequisitionSkills: { jobRequisition_ID: targetObj.ID },
          };
          break;
        case "candidate":
          skillObj = {
            name: extractedSkillString,
            candidateSkills: { candidate_ID: targetObj.ID },
          };
          break;
        default:
          break;
      }

      skillsArray.push(skillObj);
    }

    return skillsArray;
  }

  function generateNMSkillsArray(
    skills: Skill[],
    targetObj: JobRequisition | Candidate,
    target: string
  ) {
    const nmSkillsArray = [];
    for (const skill of skills) {
      let nmSkillObj;

      switch (target) {
        case "jobReq":
          nmSkillObj = {
            skill_ID: skill.ID,
            jobRequisition_ID: targetObj.ID,
          };
          break;
        case "candidate":
          nmSkillObj = {
            skill_ID: skill.ID,
            candidate_ID: targetObj.ID,
          };
          break;
        default:
          break;
      }

      nmSkillsArray.push(nmSkillObj);
    }

    return nmSkillsArray;
  }

  async function separateExistingAndNonExistingSkills(toBeCheckedSkills: string[]) {
    const existingSkills: Skill[] = [];
    const nonExistingSkills: string[] = [];

    const whereExpression = {
      name: { in: toBeCheckedSkills }
    };
    const skills = await SELECT.from(Skills).where(whereExpression);

    for (const skill of skills) {
      if (skill.name) {
        existingSkills.push(skill);
      }
    }

    for (const skillName of toBeCheckedSkills) {
      const isExisting = existingSkills.some(skill => skill.name === skillName);
      if (!isExisting) {
        nonExistingSkills.push(skillName);
      }
    }

    return { existingSkills, nonExistingSkills };
  }
};
