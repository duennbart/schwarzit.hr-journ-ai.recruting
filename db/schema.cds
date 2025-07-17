namespace skill.matching;

using {
    managed,
    cuid,
} from '@sap/cds/common';

entity Skills : cuid, managed {
    name                 : String(100) not null;
    jobRequisitionSkills : Composition of many JobRequisitionsSkills
                               on jobRequisitionSkills.skill = $self;
    candidateSkills      : Composition of many CandidateSkills
                               on candidateSkills.skill = $self;
    embeddingVector      : Vector = VECTOR_EMBEDDING(
        name, 'QUERY', 'SAP_NEB.20240715'
    ) stored @title: 'Embedding Vector';
}

entity Candidates : cuid, managed {
    name   : String(100) not null;
    cv     : LargeString;
    skills : Composition of many CandidateSkills
                 on skills.candidate = $self;
}

entity CandidateSkills : managed {
    key candidate : Association to Candidates;
    key skill     : Association to Skills;
}

entity JobRequisitions : cuid {
    title       : String;
    description : LargeString;
    skills      : Composition of many JobRequisitionsSkills
                      on skills.jobRequisition = $self;
    matches     : Association to many CandidateJobRequisitionMatchScore
                      on matches.JobRequisitionId = $self.ID;

}

entity JobRequisitionsSkills : cuid, managed {
    key jobRequisition : Association to JobRequisitions;
    key skill          : Association to Skills;
}


entity JobRequisitionsSkillCount         as
    select from JobRequisitionsSkills as jrs
    join Skills as s
        on s.ID = jrs.skill.ID
    {
        jrs.jobRequisition.ID as JobRequisitionId : UUID,
        count(s.ID)           as JobReqSkillCount
    }
    group by
        jrs.jobRequisition.ID;

entity CandidateSkillMatches             as
    select from JobRequisitionsSkills as jrs
    join Skills as ms
        on ms.ID = jrs.skill.ID
    full outer join CandidateSkills as mcs
        on 1 = 1
    join Skills as ms2
        on mcs.skill.ID = ms2.ID
    {
        key jrs.jobRequisition.ID as JobRequisitionId        : UUID,
        key mcs.candidate.ID      as CandidateID             : UUID,
        key mcs.skill.ID          as skill_ID                : UUID,
            skill                                            : Association to Skills
                                                                   on skill.ID = skill_ID,
            ms.name               as JobRequisitionSkillName : String,
            max(cosine_similarity(
                ms.embeddingVector, ms2.embeddingVector
            ))                    as MaxCosine               : Double,
            FIRST_VALUE(
                ms2.name order by cosine_similarity(
                    ms.embeddingVector, ms2.embeddingVector
                ) desc
            )                     as CandidateSkillName      : String
    }
    where
        cosine_similarity(
            ms.embeddingVector, ms2.embeddingVector
        ) > 0.7
    group by
        jrs.jobRequisition.ID,
        mcs.candidate.ID,
        mcs.skill.ID,
        ms.name,
        ms2.name;


entity CandidateSkillMatchSummary        as
    select from CandidateSkillMatches as csm {
        csm.JobRequisitionId,
        csm.CandidateID,
        count(csm.skill_ID) as CandidatSkillCount,


    }
    group by
        csm.JobRequisitionId,
        csm.CandidateID;

entity CandidateJobRequisitionMatchScore as
    select from CandidateSkillMatchSummary as csms
    join JobRequisitionsSkillCount as jrsc
        on csms.JobRequisitionId = jrsc.JobRequisitionId
    {
        key csms.JobRequisitionId   as JobRequisitionId   : UUID,
        key csms.CandidateID        as candidate_ID       : UUID,
            csms.CandidatSkillCount as CandidatSkillCount : Integer,
            jrsc.JobReqSkillCount   as JobReqSkillCount   : Integer,
            least(
                100, cast ( csms.CandidatSkillCount as Decimal) / nullif(
                    cast(
                        jrsc.JobReqSkillCount as Decimal
                    ), 0
                ) * 100
            )                       as matchScore         : Decimal(5, 2),
            machtedskills                                 : Association to many CandidateSkillMatches
                                                                on  machtedskills.JobRequisitionId = JobRequisitionId
                                                                and machtedskills.CandidateID      = candidate_ID,
            candidate                                     : Association to Candidates
                                                                on candidate.ID = candidate_ID
    };
