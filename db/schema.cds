namespace skill.matching;

using {
    managed,
    cuid,
} from '@sap/cds/common';


entity Skills : cuid, managed {
    name           : String(100) not null;
    jobRequisitionSkills : Composition of many JobRequisitionsSkills on jobRequisitionSkills.skill = $self;
    candidateSkills : Composition of many CandidateSkills on candidateSkills.skill = $self;
    embeddingVector : Vector = VECTOR_EMBEDDING(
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
        similarityScore        : Double;
}
