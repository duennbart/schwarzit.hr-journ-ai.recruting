using {
  skill.matching.JobRequisitions,
  skill.matching.Candidates,
  skill.matching.Skills,
  skill.matching.JobRequisitionsSkills,
  skill.matching.CandidateSkills,
  skill.matching.JobRequisitionsMatches,
  skill.matching.MatchedSkills
} from '../db/schema';

service jobReqService @(path: 'jobReqs') {

  entity JobRequisitionSet      as projection on JobRequisitions;
  entity CandidateSet           as projection on Candidates;

  entity SkillSet               as
      projection on Skills
      excluding {
        embeddingVector
      };

  entity JobRequisitionSkillSet as projection on JobRequisitionsSkills;
  entity CandidateSkillSet      as projection on CandidateSkills;

  action updateCandidates() returns Boolean;
}
