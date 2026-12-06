# -*- coding: utf-8 -*-
"""
Build detailed, easy-to-understand, example-rich Module 01 questions for CEH Study Portal.
"""
import json

questions = []

# =========================================================================
# Q1: CIA Triad - Integrity
# =========================================================================
questions.append({
    "id": 1,
    "category": "CIA & Security Triangle",
    "prompt": "An attacker intercepts an HTTP API transmission between a client and a banking portal and successfully alters the destination account number without being detected by either endpoint. Which pillar of the CIA Triad has been directly breached?",
    "options": [
        "Confidentiality",
        "Integrity",
        "Availability",
        "Non-repudiation"
    ],
    "answer": 1,
    "ref": "CEH v13 Module 01: Information Security Fundamentals (CIA Triad)",
    "explanation": {
        "summary": "Integrity is compromised whenever data is unauthorizedly altered, modified, forged, or deleted in transit or at rest.",
        "concept": "The CIA Triad is the holy trinity of information security. 'Integrity' means ensuring that data remains exactly as it was created—100% accurate, complete, and untampered with. If anyone tampers with a single byte, packet, or record without authorization, Integrity is immediately broken.",
        "analogy": "🎮 Game Dev / Real-World Analogy: Imagine in a multiplayer game like Unity Netcode, a player sends a packet saying 'Damage Dealt = 10'. A player runs a proxy tool (like Charles or Fiddler) to intercept that packet in-flight and changes it to 'Damage Dealt = 99999'. The server receives the modified packet and applies 99999 damage. That is a direct breach of Integrity (tampering with data in flight). In real life, it's like opening a sealed postal letter with steam, changing the recipient's bank routing number, and resealing the envelope.",
        "whyCorrect": "The question specifically highlights that the attacker 'alters the destination account number'. Alteration or modification of data without detection is the textbook definition of an Integrity violation.",
        "whyIncorrect": {
            "A": "Confidentiality is breached when unauthorized eyes READ or view secret data (eavesdropping/stealing). The question focuses on data alteration, not mere viewing.",
            "C": "Availability is breached when a system or service is taken down, crashed, or made inaccessible to legitimate users (e.g. DDoS, ransomware lockouts). The bank API is still functioning here.",
            "D": "Non-repudiation prevents a sender from falsely denying they sent a message (usually achieved via digital signatures). While related to cryptographic assurance, the fundamental CIA pillar violated by packet tampering is Integrity."
        },
        "examTip": "Remember the CIA quick-test: Confidentiality = Viewing/Snooping; Integrity = Tampering/Altering; Availability = Crashing/Denial of Service."
    }
})

# =========================================================================
# Q2: Security, Functionality, Usability Triangle
# =========================================================================
questions.append({
    "id": 2,
    "category": "CIA & Security Triangle",
    "prompt": "A Chief Information Security Officer (CISO) mandates that all remote employee workstations enforce full-disk encryption, strict biometric authentication, 20-character randomized passwords, and automatic session logouts after 60 seconds of inactivity. In terms of the Security, Functionality, and Usability triangle, what is the most direct consequence of this policy?",
    "options": [
        "Usability and functionality significantly increase due to tighter control",
        "Security increases, but system functionality remains completely unaffected",
        "Usability and functionality significantly decrease as security increases",
        "The security level actually drops because users will circumvent controls"
    ],
    "answer": 2,
    "ref": "CEH v13 Module 01: The Security, Functionality, and Usability Triangle",
    "explanation": {
        "summary": "In the Security-Functionality-Usability triangle, increasing security inherently pulls the balance away from usability and ease of functionality.",
        "concept": "Security professionals must balance three competing forces: Security (protecting assets), Functionality (what the system can do), and Usability (how easy and convenient it is for humans to use). When you max out Security, Usability and Functionality inevitably suffer because users are burdened with constant friction, delays, and complex hurdles.",
        "analogy": "🎮 Real-World Analogy: Think of protecting your house. If you install 10 heavy steel deadbolts, biometric iris scanners, and a laser grid on your front door, your house is extremely secure! But every time you want to step outside to grab the morning newspaper, it takes you 10 minutes to disarm the alarms and unlock 10 locks. The 'usability' is terrible, and the door's core 'functionality' (letting you quickly enter and leave your home) is severely impaired.",
        "whyCorrect": "Logging out users after only 60 seconds of inactivity and requiring 20-character random passwords introduces massive operational friction, making the system painful and slow to use (reducing usability and practical functionality).",
        "whyIncorrect": {
            "A": "Usability never increases when you add burdensome restrictions like 60-second timeouts and 20-character passwords; it plummets.",
            "B": "Functionality is directly affected because workflows are interrupted every minute by re-authentication screens.",
            "D": "While extreme friction often tempts users to find workarounds (like writing passwords on sticky notes), in classic CEH theoretical terminology, the direct geometric trade-off on the triangle is that increasing Security decreases Usability and Functionality."
        },
        "examTip": "EC-Council often depicts this as an equilateral triangle. Moving the needle towards one corner (Security) moves it further away from the other two (Usability and Functionality). Perfect balance is the goal of a good security architect."
    }
})

# =========================================================================
# Q3: Non-Repudiation & Cryptography
# =========================================================================
questions.append({
    "id": 3,
    "category": "CIA & Security Triangle",
    "prompt": "An executive signs a digital purchase agreement using their asymmetric private cryptographic key. Later, the executive attempts to claim in court that they never approved or sent the document. Which security concept prevents this denial?",
    "options": [
        "Confidentiality",
        "Data Redundancy",
        "Non-repudiation",
        "Fault Tolerance"
    ],
    "answer": 2,
    "ref": "CEH v13 Module 01: Information Assurance & Non-Repudiation",
    "explanation": {
        "summary": "Non-repudiation provides indisputable cryptographic proof that a specific person performed an action, preventing them from denying authenticity.",
        "concept": "Repudiation means saying: 'It wasn't me! Someone else did it!' Non-repudiation means having mathematical or undeniable evidence that guarantees a specific individual cannot refute their involvement. In asymmetric cryptography, only the sender possesses their secret Private Key. When data is signed with that private key, anyone with the public key can verify that ONLY that private key could have created the signature.",
        "analogy": "🎮 Software Analogy: Think of Git commit signing with GPG keys. If an engineer signs a git commit with their private key, they cannot later claim 'A rogue intern pushed that malicious code using my laptop!' The GPG signature mathematically links the commit directly to their unique private key. In legal terms, it is like signing a document in front of a licensed notary public with government ID and fingerprint ink.",
        "whyCorrect": "Digital signatures combine hashing (Integrity) and asymmetric private keys (Authentication) to provide Non-repudiation, making it legally and technically impossible for the signer to plausibly deny creating the signature.",
        "whyIncorrect": {
            "A": "Confidentiality keeps messages secret from eavesdroppers. Signing a document does not encrypt it or hide it; it proves authorship.",
            "B": "Data Redundancy means having duplicate copies or backups of data (e.g. RAID arrays).",
            "D": "Fault Tolerance is the ability of hardware/software to keep running even if a component fails (e.g. redundant power supplies)."
        },
        "examTip": "Whenever an exam scenario mentions 'a party tries to deny sending/approving', the answer is virtually always Non-repudiation (often verified via Asymmetric Digital Signatures or PKI)."
    }
})

# =========================================================================
# Q4: Availability & DoS
# =========================================================================
questions.append({
    "id": 4,
    "category": "CIA & Security Triangle",
    "prompt": "A distributed denial-of-service (DDoS) SYN-flood attack overwhelms an enterprise load balancer's state tables, rendering the external e-commerce portal unresponsive to legitimate paying customers. Which component of the CIA Triad has been compromised?",
    "options": [
        "Confidentiality",
        "Integrity",
        "Availability",
        "Authentication"
    ],
    "answer": 2,
    "ref": "CEH v13 Module 01: Information Security Concepts - Availability",
    "explanation": {
        "summary": "Availability guarantees that authorized users have timely, reliable, uninterrupted access to systems, data, and critical services.",
        "concept": "Availability means systems, networks, and applications are up, running, and accessible when authorized users need them. If servers are flooded, cables are cut, databases are bricked, or load balancers crash, the information is not accessible. Thus, Availability is destroyed even if no data is stolen or modified.",
        "analogy": "🎮 Game Server Analogy: Imagine launch day for a major multiplayer game. Millions of bot connections flood the login server with half-open TCP handshakes (SYN flood). The server runs out of connection memory and crashes. Legitimate players who bought the game are stuck on the 'Connecting...' screen and cannot play. No player accounts were hacked (Confidentiality is safe), no player save files were altered (Integrity is safe), but the servers are down. That is an Availability failure.",
        "whyCorrect": "The scenario explicitly states that the portal is rendered 'unresponsive to legitimate paying customers'. When authorized users cannot access the service, Availability is the compromised pillar.",
        "whyIncorrect": {
            "A": "Confidentiality was not breached because no sensitive card data or credentials were leaked to the attacker.",
            "B": "Integrity remains intact because no web pages, database prices, or inventory records were changed or corrupted.",
            "D": "Authentication is the process of verifying user identity (passwords/tokens). The users aren't failing authentication; they can't even connect to the server."
        },
        "examTip": "Any DoS, DDoS, ransomware blackout, power failure, hardware fault, or resource exhaustion scenario is an attack on AVAILABILITY."
    }
})

# =========================================================================
# Q5: Simultaneous CIA Breach
# =========================================================================
questions.append({
    "id": 5,
    "category": "CIA & Security Triangle",
    "prompt": "Which of the following scenarios best demonstrates a simultaneous compromise of BOTH Confidentiality and Integrity?",
    "options": [
        "An attacker runs a slow port scan on an internal router and captures firewall rules",
        "An attacker extracts an unencrypted customer database file and modifies account balances before exiting",
        "An attacker executes an amplification attack that consumes all uplink bandwidth",
        "A rogue employee deletes system logs to hide that they visited social media websites"
    ],
    "answer": 1,
    "ref": "CEH v13 Module 01: Security Fundamentals - Multi-Vector Impact",
    "explanation": {
        "summary": "Stealing unencrypted data breaches Confidentiality (unauthorized access), while altering account balances breaches Integrity (unauthorized modification).",
        "concept": "Security incidents rarely happen in isolation. To test your foundational grasp, certification exams often ask you to map real-world incident actions to the CIA triad pillars. Confidentiality = privacy breached. Integrity = truth/accuracy breached. Availability = uptime breached.",
        "analogy": "🎮 Database Analogy: Think of an attacker breaking into a game's SQL database: 1) They copy all player emails and passwords to their local hard drive (Confidentiality is gone!). 2) They run `UPDATE Users SET Coins = 9999999 WHERE Username = 'Attacker'` (Integrity is gone!). Both pillars were simultaneously compromised in that single intrusion.",
        "whyCorrect": "Extracting unencrypted customer records violates Confidentiality because sensitive private data was viewed and stolen by an unauthorized actor. Modifying account balances violates Integrity because financial records were tampered with.",
        "whyIncorrect": {
            "A": "Capturing firewall rules is an information disclosure (Confidentiality / Reconnaissance), but no rules were altered (no Integrity loss).",
            "C": "Consuming uplink bandwidth is a pure Denial of Service affecting Availability.",
            "D": "Deleting logs is an attempt to cover tracks affecting Integrity of audit records, but no unauthorized viewing of proprietary customer data is mentioned."
        },
        "examTip": "On multi-part questions, identify each action separately: 'Extracts data' = Confidentiality; 'Modifies balances' = Integrity. Match both parts to the answer."
    }
})

# Save partial checkpoint script
with open("temp_questions_part1.json", "w", encoding="utf-8") as f:
    json.dump(questions, f, indent=2)
print("Part 1 questions built successfully:", len(questions))
