// ResumeTemplates/Template6.js

import { jsPDF } from "jspdf";

export function generateTemplate6PDF(resume) {
  const doc = new jsPDF("portrait", "pt", "letter");
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Define columns
  const leftColumnWidth = pageWidth / 2 - 40;
  const rightColumnWidth = pageWidth / 2 - 40;
  
  // Margins & positions
  const leftMargin = 60;
  const rightColumnStart = pageWidth / 2 + 20;
  let leftY = 80;  // starting Y position for left column
  let rightY = 80; // starting Y position for right column
  const lineHeight = 18;
  const sectionGap = 30;
  
  // Colors & Fonts
  const textColor = [60, 60, 60];     // dark gray for text
  const headingColor = [60, 60, 60];  // dark gray for headings

  // -------------------------
  // LEFT COLUMN: Name, Title, Education, Work Experience
  // -------------------------
  
  // Name (split into first and last name if possible)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(40);
  doc.setTextColor(...textColor);
  
  // Extract first and last name from name field if possible
  let firstName = "PAUL";
  let lastName = "GREEN";
  
  if (resume.name) {
    const nameParts = resume.name.split(' ');
    if (nameParts.length >= 2) {
      firstName = nameParts[0].toUpperCase();
      lastName = nameParts.slice(1).join(' ').toUpperCase();
    } else {
      // If only one word name
      firstName = resume.name.toUpperCase();
      lastName = "";
    }
  }
  
  doc.text(firstName, leftMargin, leftY);
  leftY += 60;
  if (lastName) {
    doc.text(lastName, leftMargin, leftY);
    leftY += 50;
  }

  // Job Title (from first job in workExperience or default)
  doc.setFont("helvetica", "normal");
  doc.setFontSize(16);
  doc.setTextColor(...textColor);
  
  let jobTitle = "BUSINESS ANALYST";
  if (resume.workExperience && resume.workExperience.length > 0 && resume.workExperience[0].jobTitle) {
    jobTitle = resume.workExperience[0].jobTitle.toUpperCase();
  }
  
  doc.text(jobTitle, leftMargin, leftY);
  leftY += 45;

  // Education section heading
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(...headingColor);
  doc.text("EDUCATION", leftMargin, leftY);
  leftY += sectionGap;

  // Add education details if available
  if (resume.education && resume.education.length > 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    
    resume.education.forEach((edu) => {
      if (edu.degree) {
        doc.setFont("helvetica", "bold");
        doc.text(edu.degree, leftMargin, leftY);
        leftY += lineHeight;
      }
      
      if (edu.school) {
        doc.setFont("helvetica", "normal");
        doc.text(edu.school, leftMargin, leftY);
        leftY += lineHeight;
      }
      
      if (edu.graduationYear) {
        doc.text(edu.graduationYear, leftMargin, leftY);
        leftY += lineHeight;
      }
      
      leftY += 15; // Space between education entries
    });
  }
  
  leftY += 10; // Add some space before next section

  // Work Experience section heading
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(...headingColor);
  doc.text("WORK EXPERIENCE", leftMargin, leftY);
  leftY += sectionGap;
  
  // Add work experience details if available
  if (resume.workExperience && resume.workExperience.length > 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    
    resume.workExperience.forEach((exp) => {
      if (exp.jobTitle) {
        doc.setFont("helvetica", "bold");
        doc.text(exp.jobTitle, leftMargin, leftY);
        leftY += lineHeight;
      }
      
      if (exp.company) {
        doc.setFont("helvetica", "normal");
        doc.text(exp.company, leftMargin, leftY);
        leftY += lineHeight;
      }
      
      if (exp.startDate || exp.endDate) {
        const dateRange = `${exp.startDate || ""} - ${exp.endDate || ""}`;
        doc.text(dateRange, leftMargin, leftY);
        leftY += lineHeight;
      }
      
      if (exp.responsibilities) {
        const respLines = doc.splitTextToSize(exp.responsibilities, leftColumnWidth);
        respLines.forEach((line) => {
          doc.text(line, leftMargin, leftY);
          leftY += lineHeight - 3; // Slightly tighter spacing for description text
        });
      }
      
      leftY += 15; // Space between experiences
    });
  }

  // -------------------------
  // RIGHT COLUMN: Contact Info, Profile, Skills, Certifications
  // -------------------------
  
  // Draw a vertical line between left and right columns
  doc.setDrawColor(200, 200, 200); // Light gray color
  doc.setLineWidth(1);
  doc.line(pageWidth / 2, 40, pageWidth / 2, pageHeight - 40);
  
  // Contact Information with proper icons
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(...textColor);
  
  // Use a standard font with icon characters - Symbol font contains many common icons
  const standardIcons = {
    phone: "☏", // Phone symbol
    email: "✉", // Envelope symbol
    house: "⌂", // House symbol
    web: "⊕"    // Circled plus symbol
  };
  
  // Phone with proper phone icon
  if (resume.phone) {
    doc.setFont("symbol", "normal");
    doc.text(standardIcons.phone, rightColumnStart - 15, rightY);
    doc.setFont("helvetica", "normal");
    doc.text(resume.phone, rightColumnStart, rightY);
    rightY += 30;
  }
  
  // Email with proper email icon
  if (resume.email) {
    doc.setFont("symbol", "normal");
    doc.text(standardIcons.email, rightColumnStart - 15, rightY);
    doc.setFont("helvetica", "normal");
    doc.text(resume.email, rightColumnStart, rightY);
    rightY += 30;
  }
  
  // Address with proper house icon
  if (resume.address) {
    doc.setFont("symbol", "normal");
    doc.text(standardIcons.house, rightColumnStart - 15, rightY);
    doc.setFont("helvetica", "normal");
    
    const addressLines = doc.splitTextToSize(resume.address, rightColumnWidth);
    addressLines.forEach((line, i) => {
      doc.text(line, rightColumnStart, rightY + (i * lineHeight));
    });
    rightY += (addressLines.length * lineHeight) + 10;
  }
  
  // LinkedIn with web icon
  doc.setFont("symbol", "normal");
  doc.text(standardIcons.web, rightColumnStart - 15, rightY);
  doc.setFont("helvetica", "normal");
  
  const linkedinText = "LinkedIn | Portfolio";
  doc.text(linkedinText, rightColumnStart, rightY);
  if (resume.linkedIn) {
    doc.setTextColor(0, 0, 255); // Blue for links
    doc.textWithLink("LinkedIn", rightColumnStart, rightY, { url: resume.linkedIn });
    doc.setTextColor(...textColor);
  }
  rightY += 40;
  
  // Profile Section
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(...headingColor);
  doc.text("PROFILE", rightColumnStart, rightY);
  rightY += 25;
  
  // Profile/Summary text
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(...textColor);
  
  if (resume.summary) {
    const profileLines = doc.splitTextToSize(resume.summary, rightColumnWidth);
    profileLines.forEach((line) => {
      doc.text(line, rightColumnStart, rightY);
      rightY += lineHeight;
    });
  }
  rightY += 25;
  
  // Skills Section
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(...headingColor);
  doc.text("SKILLS", rightColumnStart, rightY);
  rightY += 25;
  
  // Skills with bullet points
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(...textColor);
  
  if (resume.skills && resume.skills.length > 0) {
    resume.skills.forEach((skill) => {
      // Bullet point
      doc.text("•", rightColumnStart, rightY);
      // Skill text with indentation
      doc.text(skill, rightColumnStart + 15, rightY);
      rightY += lineHeight + 2;
    });
  }
  rightY += 15;
  
  // Certifications Section (if available in additionalContent)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(...headingColor);
  doc.text("CERTIFICATIONS", rightColumnStart, rightY);
  rightY += 25;
  
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(...textColor);
  
  // Sample certifications if none provided
  const certifications = [
    {
      name: "Entry Certificate in Business Analysis",
      organization: "International Institute of Business Analysis (IIBA)",
      year: "2022"
    },
    {
      name: "Leadership Essentials Certificate",
      organization: "Cornell University",
      year: "2020"
    }
  ];
  
  certifications.forEach((cert) => {
    doc.text(`${cert.name},`, rightColumnStart, rightY);
    rightY += lineHeight;
    doc.text(`${cert.organization},`, rightColumnStart, rightY);
    rightY += lineHeight;
    doc.text(`${cert.year}`, rightColumnStart, rightY);
    rightY += 25;
  });

  return doc;
}