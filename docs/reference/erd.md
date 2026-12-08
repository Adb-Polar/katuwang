```mermaid
erDiagram

        Role {
            SUPER_ADMIN SUPER_ADMIN
ADMIN ADMIN
STUDENT_TUTOR STUDENT_TUTOR
STUDENT_LEARNER STUDENT_LEARNER
        }
    


        AccountStatus {
            ACTIVE ACTIVE
SUSPENDED SUSPENDED
BANNED BANNED
PENDING PENDING
DECLINED DECLINED
        }
    


        GradeLevel {
            GRADE_7 GRADE_7
GRADE_8 GRADE_8
GRADE_9 GRADE_9
GRADE_10 GRADE_10
GRADE_11 GRADE_11
GRADE_12 GRADE_12
        }
    


        QualificationReviewStatus {
            UNREVIEWED UNREVIEWED
DEMO DEMO
APPROVED APPROVED
        }
    


        CertificationApprovalMethod {
            ASSESSMENT ASSESSMENT
MANUAL MANUAL
        }
    


        TopicCertificationStatus {
            PENDING PENDING
CERTIFIED CERTIFIED
REJECTED REJECTED
        }
    


        ClassStatus {
            SCHEDULED SCHEDULED
COMPLETED COMPLETED
CANCELLED CANCELLED
SUSPENDED SUSPENDED
BANNED BANNED
        }
    


        ClassAppealStatus {
            PENDING PENDING
APPROVED APPROVED
REJECTED REJECTED
        }
    


        ReportTargetType {
            TUTOR TUTOR
CLASS CLASS
LEARNER LEARNER
        }
    


        ReportStatus {
            PENDING PENDING
RESOLVED RESOLVED
DISMISSED DISMISSED
        }
    


        ReportViolationType {
            HARASSMENT_OR_BULLYING HARASSMENT_OR_BULLYING
ANONYMITY_BREACH ANONYMITY_BREACH
SOLICITING_PAYMENT SOLICITING_PAYMENT
DISCRIMINATION DISCRIMINATION
UNPROFESSIONAL_CONDUCT UNPROFESSIONAL_CONDUCT
NO_SHOW_OR_ABSENCE NO_SHOW_OR_ABSENCE
MISLEADING_ACADEMIC_INFO MISLEADING_ACADEMIC_INFO
MISLEADING_CLASS_INFO MISLEADING_CLASS_INFO
OFF_TOPIC_SESSIONS OFF_TOPIC_SESSIONS
SPAM_OR_DUPLICATE SPAM_OR_DUPLICATE
SCHEDULE_ABUSE SCHEDULE_ABUSE
INAPPROPRIATE_CONTENT INAPPROPRIATE_CONTENT
OTHER OTHER
DISRUPTIVE_BEHAVIOR DISRUPTIVE_BEHAVIOR
REPEATED_ABSENCE REPEATED_ABSENCE
ACADEMIC_DISHONESTY ACADEMIC_DISHONESTY
        }
    


        SessionStatus {
            SCHEDULED SCHEDULED
COMPLETED COMPLETED
CANCELLED CANCELLED
        }
    


        TopicRequestStatus {
            OPEN OPEN
ACCEPTED ACCEPTED
ENROLLED ENROLLED
FULFILLED FULFILLED
CANCELLED CANCELLED
        }
    


        AssessmentAttemptStatus {
            IN_PROGRESS IN_PROGRESS
PASSED PASSED
FAILED FAILED
        }
    


        QuestionRequestStatus {
            OPEN OPEN
RESOLVED RESOLVED
DISMISSED DISMISSED
        }
    


        QuestionOrigin {
            BANK BANK
TUTOR TUTOR
        }
    


        SessionTestStatus {
            DRAFT DRAFT
PUBLISHED PUBLISHED
CLOSED CLOSED
        }
    


        SessionTestKind {
            PRE PRE
POST POST
        }
    


        SessionTestAttemptStatus {
            IN_PROGRESS IN_PROGRESS
SUBMITTED SUBMITTED
        }
    


        CertificateEmailStatus {
            PENDING PENDING
PROCESSING PROCESSING
SENT SENT
FAILED FAILED
        }
    


        QualificationApprovalMethod {
            QUALIFIED_REVIEW QUALIFIED_REVIEW
ADMIN_APPROVAL ADMIN_APPROVAL
        }
    


        ContactCategory {
            ACCOUNT_ACCESS ACCOUNT_ACCESS
SUSPENSION_OR_BAN SUSPENSION_OR_BAN
REGISTRATION REGISTRATION
OTHER OTHER
        }
    


        ContactMessageStatus {
            OPEN OPEN
HANDLED HANDLED
        }
    


        GradeChangeStatus {
            PENDING PENDING
APPROVED APPROVED
REJECTED REJECTED
CANCELLED CANCELLED
        }
    
  "users" {
    String id "🗝️"
    String anonymousId 
    String firstName 
    String lastName 
    String email 
    String password 
    Int sessionVersion 
    String recoveryEmail "❓"
    DateTime recoveryEmailVerifiedAt "❓"
    Role role 
    GradeLevel gradeLevel 
    String section 
    String studentIdNumber "❓"
    String adviserTeacherName "❓"
    String contactInfo "❓"
    Boolean consentGiven 
    AccountStatus status 
    String statusReason "❓"
    DateTime statusUpdatedAt "❓"
    DateTime statusExpiresAt "❓"
    DateTime createdAt 
    DateTime updatedAt 
    DateTime emailVerifiedAt "❓"
    String image "❓"
    String imageKey "❓"
    Boolean profilePictureLocked 
    DateTime profilePictureUpdatedAt "❓"
    }
  

  "password_reset_tokens" {
    String id "🗝️"
    String userId 
    String tokenHash 
    DateTime expiresAt 
    DateTime usedAt "❓"
    DateTime createdAt 
    }
  

  "verification_tokens" {
    String id "🗝️"
    String userId 
    String tokenHash 
    DateTime expiresAt 
    DateTime usedAt "❓"
    DateTime createdAt 
    }
  

  "recovery_email_tokens" {
    String id "🗝️"
    String userId 
    String email 
    String tokenHash 
    DateTime expiresAt 
    DateTime usedAt "❓"
    DateTime createdAt 
    }
  

  "tutor_profiles" {
    String id "🗝️"
    String userId 
    }
  

  "topic_certifications" {
    String id "🗝️"
    String tutorProfileId 
    String subject 
    String topic 
    TopicCertificationStatus status 
    DateTime requestedAt 
    DateTime certifiedAt "❓"
    DateTime reviewedAt "❓"
    String reviewNote "❓"
    CertificationApprovalMethod approvalMethod "❓"
    String approvalEvidence "❓"
    String qualifyingAttemptId "❓"
    }
  

  "id_counters" {
    String role "🗝️"
    Int count 
    }
  

  "subjects" {
    Json gradeLevels "❓"
    String id "🗝️"
    String slug 
    String name 
    Int order 
    Boolean active 
    DateTime createdAt 
    DateTime updatedAt 
    Json curriculum "❓"
    }
  

  "topics" {
    Json gradeLevels "❓"
    String id "🗝️"
    String subjectId 
    String name 
    Int order 
    Boolean active 
    DateTime createdAt 
    Json curriculum "❓"
    }
  

  "tutor_classes" {
    DateTime completedAt "❓"
    String id "🗝️"
    String code 
    String tutorProfileId 
    String subject 
    GradeLevel gradeLevel "❓"
    String description "❓"
    Int maxStudents 
    String building "❓"
    String room "❓"
    String meetingLink "❓"
    Boolean published 
    ClassStatus status 
    String suspendedReason "❓"
    DateTime suspendedUntil "❓"
    DateTime createdAt 
    DateTime updatedAt 
    }
  

  "class_topics" {
    String id "🗝️"
    String classId 
    String topic 
    }
  

  "class_sessions" {
    String id "🗝️"
    String classId 
    String topic 
    DateTime scheduledAt 
    Int duration 
    SessionStatus status 
    DateTime createdAt 
    DateTime updatedAt 
    }
  

  "class_enrollments" {
    String id "🗝️"
    String classId 
    String learnerId 
    DateTime enrolledAt 
    DateTime withdrawnAt "❓"
    }
  

  "topic_requests" {
    String id "🗝️"
    String learnerId 
    String subject 
    GradeLevel gradeLevel 
    String note "❓"
    TopicRequestStatus status 
    String fulfilledClassId "❓"
    String directedTutorProfileId "❓"
    DateTime createdAt 
    DateTime updatedAt 
    DateTime expiresAt 
    DateTime lastSubmittedAt 
    }
  

  "topic_request_history" {
    String id "🗝️"
    String requestId 
    String actorId "❓"
    String eventType 
    DateTime createdAt 
    Json before "❓"
    Json after 
    }
  

  "topic_request_topics" {
    String id "🗝️"
    String requestId 
    String topic 
    }
  

  "topic_request_slots" {
    String date "❓"
    String id "🗝️"
    String requestId 
    String day 
    String startTime 
    String endTime 
    }
  

  "class_recommendations" {
    String id "🗝️"
    String classId 
    String learnerId 
    String adminId 
    String note "❓"
    DateTime createdAt 
    DateTime dismissedAt "❓"
    }
  

  "audit_logs" {
    String id "🗝️"
    String adminId 
    String action 
    String targetType 
    String targetId 
    String reason "❓"
    DateTime createdAt 
    }
  

  "platform_settings" {
    String key "🗝️"
    String value 
    DateTime updatedAt 
    }
  

  "seed_data_rebuilds" {
    String id "🗝️"
    String revision 
    String adminId 
    String reason 
    Bytes backup 
    String backupSha256 
    Json summary 
    DateTime createdAt 
    }
  

  "assessment_questions" {
    String id "🗝️"
    String subject 
    String topic 
    String prompt 
    String explanation "❓"
    Boolean active 
    QuestionOrigin origin 
    String createdById 
    String ownerTutorProfileId "❓"
    DateTime lockedAt "❓"
    Int version 
    QualificationReviewStatus reviewStatus 
    QualificationApprovalMethod qualificationApprovalMethod "❓"
    DateTime qualificationReviewedAt "❓"
    String qualificationReviewerId "❓"
    String qualificationCompetency "❓"
    String qualificationEvidence "❓"
    String qualificationReviewerCredentials "❓"
    String previousVersionId "❓"
    DateTime createdAt 
    DateTime updatedAt 
    }
  

  "assessment_options" {
    String id "🗝️"
    String questionId 
    String text 
    Boolean isCorrect 
    Int position 
    }
  

  "assessment_attempts" {
    String id "🗝️"
    String tutorProfileId 
    String subject 
    String topic 
    Int attemptNo 
    AssessmentAttemptStatus status 
    Boolean certificationEligible 
    Int questionCount 
    Int correctCount 
    Int scorePercent 
    Int passPercent 
    DateTime startedAt 
    DateTime submittedAt "❓"
    Int timeLimitMinutes "❓"
    }
  

  "assessment_attempt_items" {
    String id "🗝️"
    String attemptId 
    String questionId 
    Int position 
    String selectedOptionId "❓"
    Boolean isCorrect "❓"
    }
  

  "question_requests" {
    String id "🗝️"
    String tutorProfileId 
    String subject 
    String topic 
    String note "❓"
    QuestionRequestStatus status 
    String resolvedById "❓"
    DateTime resolvedAt "❓"
    String resolutionNote "❓"
    DateTime createdAt 
    DateTime updatedAt 
    }
  

  "notifications" {
    String id "🗝️"
    String userId 
    String type 
    String message 
    String link "❓"
    DateTime readAt "❓"
    DateTime createdAt 
    }
  

  "chatbot_misses" {
    String id "🗝️"
    String message 
    Role role 
    String userId "❓"
    DateTime createdAt 
    }
  

  "class_appeals" {
    String id "🗝️"
    String classId 
    String tutorProfileId 
    String reason 
    ClassAppealStatus status 
    String reviewNote "❓"
    String reviewedById "❓"
    DateTime reviewedAt "❓"
    DateTime createdAt 
    }
  

  "reports" {
    String id "🗝️"
    String reporterId 
    ReportTargetType targetType 
    String reportedTutorProfileId "❓"
    String classId "❓"
    String reportedLearnerId "❓"
    String details "❓"
    ReportStatus status 
    String resolutionNote "❓"
    String reviewedById "❓"
    DateTime reviewedAt "❓"
    DateTime createdAt 
    }
  

  "report_violations" {
    String id "🗝️"
    String reportId 
    ReportViolationType type 
    }
  

  "session_tests" {
    String id "🗝️"
    String sessionId 
    String title 
    String instructions "❓"
    Int timeLimitMinutes "❓"
    SessionTestStatus status 
    DateTime publishedAt "❓"
    DateTime pretestClosedAt "❓"
    DateTime posttestOpenedAt "❓"
    DateTime closedAt "❓"
    DateTime createdAt 
    DateTime updatedAt 
    }
  

  "session_test_questions" {
    String id "🗝️"
    String sessionTestId 
    String questionId 
    Int position 
    }
  

  "session_test_attempts" {
    String id "🗝️"
    String sessionTestId 
    String learnerId 
    SessionTestKind kind 
    SessionTestAttemptStatus status 
    Int totalQuestions 
    Int correctCount 
    Int scorePercent 
    DateTime startedAt 
    DateTime submittedAt "❓"
    Int timeLimitMinutes "❓"
    }
  

  "session_test_attempt_items" {
    String id "🗝️"
    String attemptId 
    String questionId 
    Int position 
    String selectedOptionId "❓"
    Boolean isCorrect "❓"
    }
  

  "recovery_challenges" {
    String id "🗝️"
    String userId 
    String tokenHash 
    String purpose 
    String email 
    String codeHash "❓"
    Int attempts 
    DateTime verifiedAt "❓"
    DateTime usedAt "❓"
    DateTime expiresAt 
    DateTime createdAt 
    }
  

  "completion_certificates" {
    String id "🗝️"
    String certificateNumber 
    String learnerId 
    String tutorId 
    String classId 
    String learnerName 
    String tutorName 
    String subjectName 
    String classCode 
    DateTime completedAt 
    DateTime issuedAt 
    Bytes pdf "❓"
    CertificateEmailStatus emailStatus 
    DateTime emailSentAt "❓"
    Int attempts 
    DateTime nextAttemptAt "❓"
    String leaseToken "❓"
    DateTime leaseExpiresAt "❓"
    String lastError "❓"
    DateTime createdAt 
    DateTime updatedAt 
    }
  

  "contact_messages" {
    String id "🗝️"
    String name 
    String email 
    ContactCategory category 
    String message 
    ContactMessageStatus status 
    String handledById "❓"
    DateTime handledAt "❓"
    DateTime createdAt 
    }
  

  "grade_level_change_requests" {
    String id "🗝️"
    String userId 
    GradeLevel fromGrade 
    GradeLevel toGrade 
    String reason "❓"
    GradeChangeStatus status 
    String reviewedById "❓"
    String reviewNote "❓"
    DateTime createdAt 
    DateTime reviewedAt "❓"
    }
  
    "users" |o--|| "Role" : "enum:role"
    "users" |o--|| "GradeLevel" : "enum:gradeLevel"
    "users" |o--|| "AccountStatus" : "enum:status"
    "password_reset_tokens" }o--|| "users" : "user"
    "verification_tokens" }o--|| "users" : "user"
    "recovery_email_tokens" }o--|| "users" : "user"
    "tutor_profiles" |o--|| "users" : "user"
    "topic_certifications" |o--|| "TopicCertificationStatus" : "enum:status"
    "topic_certifications" |o--|o "CertificationApprovalMethod" : "enum:approvalMethod"
    "topic_certifications" }o--|o "assessment_attempts" : "qualifyingAttempt"
    "topic_certifications" }o--|| "tutor_profiles" : "tutorProfile"
    "topics" }o--|| "subjects" : "subject"
    "tutor_classes" |o--|o "GradeLevel" : "enum:gradeLevel"
    "tutor_classes" |o--|| "ClassStatus" : "enum:status"
    "tutor_classes" }o--|| "tutor_profiles" : "tutorProfile"
    "class_topics" }o--|| "tutor_classes" : "class"
    "class_sessions" |o--|| "SessionStatus" : "enum:status"
    "class_sessions" }o--|| "tutor_classes" : "class"
    "class_enrollments" }o--|| "tutor_classes" : "class"
    "class_enrollments" }o--|| "users" : "learner"
    "topic_requests" |o--|| "GradeLevel" : "enum:gradeLevel"
    "topic_requests" |o--|| "TopicRequestStatus" : "enum:status"
    "topic_requests" }o--|o "tutor_profiles" : "directedTutor"
    "topic_requests" }o--|o "tutor_classes" : "fulfilledClass"
    "topic_requests" }o--|| "users" : "learner"
    "topic_request_history" }o--|| "topic_requests" : "request"
    "topic_request_topics" }o--|| "topic_requests" : "request"
    "topic_request_slots" }o--|| "topic_requests" : "request"
    "class_recommendations" }o--|| "users" : "admin"
    "class_recommendations" }o--|| "tutor_classes" : "class"
    "class_recommendations" }o--|| "users" : "learner"
    "audit_logs" }o--|| "users" : "admin"
    "assessment_questions" |o--|| "QuestionOrigin" : "enum:origin"
    "assessment_questions" |o--|| "QualificationReviewStatus" : "enum:reviewStatus"
    "assessment_questions" |o--|o "QualificationApprovalMethod" : "enum:qualificationApprovalMethod"
    "assessment_questions" }o--|o "users" : "qualificationReviewer"
    "assessment_questions" |o--|o "assessment_questions" : "previousVersion"
    "assessment_questions" }o--|| "users" : "createdBy"
    "assessment_questions" }o--|o "tutor_profiles" : "ownerTutorProfile"
    "assessment_options" }o--|| "assessment_questions" : "question"
    "assessment_attempts" |o--|| "AssessmentAttemptStatus" : "enum:status"
    "assessment_attempts" }o--|| "tutor_profiles" : "tutorProfile"
    "assessment_attempt_items" }o--|| "assessment_attempts" : "attempt"
    "assessment_attempt_items" }o--|| "assessment_questions" : "question"
    "assessment_attempt_items" }o--|o "assessment_options" : "selectedOption"
    "question_requests" |o--|| "QuestionRequestStatus" : "enum:status"
    "question_requests" }o--|o "users" : "resolvedBy"
    "question_requests" }o--|| "tutor_profiles" : "tutorProfile"
    "notifications" }o--|| "users" : "user"
    "chatbot_misses" |o--|| "Role" : "enum:role"
    "chatbot_misses" }o--|o "users" : "user"
    "class_appeals" |o--|| "ClassAppealStatus" : "enum:status"
    "class_appeals" }o--|| "tutor_classes" : "class"
    "class_appeals" }o--|o "users" : "reviewedBy"
    "class_appeals" }o--|| "tutor_profiles" : "tutorProfile"
    "reports" |o--|| "ReportTargetType" : "enum:targetType"
    "reports" |o--|| "ReportStatus" : "enum:status"
    "reports" }o--|o "tutor_classes" : "class"
    "reports" }o--|o "tutor_profiles" : "reportedTutorProfile"
    "reports" }o--|o "users" : "reportedLearner"
    "reports" }o--|| "users" : "reporter"
    "reports" }o--|o "users" : "reviewedBy"
    "report_violations" |o--|| "ReportViolationType" : "enum:type"
    "report_violations" }o--|| "reports" : "report"
    "session_tests" |o--|| "SessionTestStatus" : "enum:status"
    "session_tests" |o--|| "class_sessions" : "session"
    "session_test_questions" }o--|| "assessment_questions" : "question"
    "session_test_questions" }o--|| "session_tests" : "sessionTest"
    "session_test_attempts" |o--|| "SessionTestKind" : "enum:kind"
    "session_test_attempts" |o--|| "SessionTestAttemptStatus" : "enum:status"
    "session_test_attempts" }o--|| "users" : "learner"
    "session_test_attempts" }o--|| "session_tests" : "sessionTest"
    "session_test_attempt_items" }o--|| "session_test_attempts" : "attempt"
    "session_test_attempt_items" }o--|| "assessment_questions" : "question"
    "session_test_attempt_items" }o--|o "assessment_options" : "selectedOption"
    "recovery_challenges" }o--|| "users" : "user"
    "completion_certificates" |o--|| "CertificateEmailStatus" : "enum:emailStatus"
    "completion_certificates" }o--|| "users" : "learner"
    "completion_certificates" }o--|| "users" : "tutor"
    "completion_certificates" }o--|| "tutor_classes" : "class"
    "contact_messages" |o--|| "ContactCategory" : "enum:category"
    "contact_messages" |o--|| "ContactMessageStatus" : "enum:status"
    "contact_messages" }o--|o "users" : "handledBy"
    "grade_level_change_requests" |o--|| "GradeLevel" : "enum:fromGrade"
    "grade_level_change_requests" |o--|| "GradeLevel" : "enum:toGrade"
    "grade_level_change_requests" |o--|| "GradeChangeStatus" : "enum:status"
    "grade_level_change_requests" }o--|| "users" : "user"
    "grade_level_change_requests" }o--|o "users" : "reviewedBy"
```
