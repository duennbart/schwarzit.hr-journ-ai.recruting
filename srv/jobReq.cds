using {
  skill.matching.JobRequisitions,
  skill.matching.Candidates,
  skill.matching.Skills,
  skill.matching.JobRequisitionsSkills,
  skill.matching.CandidateSkills,
  //skill.matching.JobRequisitionsMatches,
  //skill.matching.MatchedSkills,
  //skill.matching.CandidateSkillMatches
} from '../db/schema';

service jobReqService @(path: 'jobReqs') {

  entity JobRequisitionSet                                           as projection on JobRequisitions
    actions {
      // bound actions/functions
      action calculateMatches();
    };

  entity CandidateSet                                                as projection on Candidates;

  entity SkillSet                                                    as
    projection on Skills
    excluding {
      embeddingVector
    };

  entity JobRequisitionSkillSet                                      as projection on JobRequisitionsSkills;
  //entity MatchedSkillsSet                                            as projection on MatchedSkills;
  //entity JobRequisitionMatchesSet                                    as projection on JobRequisitionsMatches;
  entity CandidateSkillSet                                           as projection on CandidateSkills;
  //entity CandidateSkillMatchesSet                                    as projection on CandidateSkillMatches;

 

  entity SkillCosineSimilarity(skill_id_1 : UUID, skill_id_2 : UUID) as
    select from Skills as s1
    join Skills as s2
      on s2.ID = :skill_id_2
    {
      s1.ID   as SkillID_1         : UUID,
      s1.name as SkillName_1       : String,
      s2.ID   as SkillID_2         : UUID,
      s2.name as SkillName_2       : String,
      cosine_similarity(
        s1.embeddingVector, s2.embeddingVector
      )       as COSINE_SIMILARITY : Double
    }
    where
      s1.ID = :skill_id_1;


       

  // create a  entity to return skills with cosine similarity between CandidateSkills and JobRequisitionsSkills grouped by candidates 
  // entity CandidateSkillCosineSimilarity as select from CandidateSkills as cs
  //   join JobRequisitionsSkills as jrs
  //     join Skills as s
  //       on s.ID = cs.skill.ID
  //       join Skills as s2
  //         on s2.ID = jrs.skill.ID
  //   {
  //     jrs.jobRequisition.ID as JobRequisitionID : UUID,
  //     c.ID   as CandidateID        : UUID,
  //     c.name as CandidateName      : String,
  //     s.ID               : UUID,
  //     s.name             : String,
  //     cosine_similarity(
  //       s.embeddingVector, s2.embeddingVector
  //     ) as COSINE_SIMILARITY
  //   };
    

  action updateCandidates() returns Boolean;

}
