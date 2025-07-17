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
    matches     : Composition of many JobRequisitionsMatches
                      on matches.jobRequisition = $self;

}

entity JobRequisitionsSkills : cuid, managed {
    key jobRequisition : Association to JobRequisitions;
    key skill          : Association to Skills;
}

entity JobRequisitionsMatches : cuid, managed {
    jobRequisition : Association to JobRequisitions;
    candidate      : Association to Candidates;
    matchScore     : Double;
    machtedskills  : Composition of many MatchedSkills
                         on machtedskills.JobRequisitionsMatches = $self;
}

entity MatchedSkills : cuid, managed {
    key JobRequisitionsMatches : Association to JobRequisitionsMatches;
    key skill                  : Association to Skills;
}




entity CandidateSkillMatches as
    select from JobRequisitionsSkills as jrs
    join Skills as ms
        on ms.ID = jrs.skill.ID
    full outer join CandidateSkills as mcs
        on 1 = 1
    join Skills as ms2
        on mcs.skill.ID = ms2.ID
    {
        jrs.jobRequisition.ID as JobRequisitionId        : UUID,
        mcs.candidate.ID      as CandidateID             : UUID,
        mcs.skill.ID          as skill_ID                : UUID,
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

