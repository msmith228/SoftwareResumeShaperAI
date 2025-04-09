import React, { useState, useEffect, useRef } from "react";
import * as yup from "yup";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { auth } from "../../firebase"; // adjust the path to your firebase config file
import { Plus, ArrowUp, ArrowDown, Sparkles } from "lucide-react"

import { generateTemplate2PDF } from "./ResumeTemplates/Template2";
import { generateTemplate3PDF } from "./ResumeTemplates/Template3";
import { generateTemplate4PDF } from "./ResumeTemplates/Template4";
import { generateTemplate5PDF } from "./ResumeTemplates/Template5";
import { generateTemplate6PDF } from "./ResumeTemplates/Template6";
import { generateTemplate7PDF } from "./ResumeTemplates/Template7";

import temp2 from "../../assets/images/temp2.webp";
import temp3 from "../../assets/images/temp3.webp";
import temp4 from "../../assets/images/temp5.webp";
import temp5 from "../../assets/images/temp.webp";
import temp6 from "../../assets/images/temp6.webp";
import temp7 from "../../assets/images/temp7.webp";

// Yup schema for Personal Information (Step 1)
const personalInfoSchema = yup.object().shape({
  name: yup
    .string()
    .required("Name is required")
    .matches(/^[A-Za-z\s]+$/, "Name can only contain letters and spaces"),
  phone: yup
    .string()
    .required("Phone is required")
    .matches(/^\+?[0-9\s\-().]{7,}$/, "Invalid phone number"),
  email: yup
    .string()
    .email("Invalid email address")
    .required("Email is required"),
  address: yup.string().required("Address is required"),
  // linkedIn: yup
  //   .string()
  //   .required("LinkedIn URL is required"),
  // .matches(/^https?:\/\/(www\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+$/, "Invalid LinkedIn URL"),
});

const ResumeBuilder = () => {
  // We now have 8 steps (Step 5 is for Additional Content)
  const [step, setStep] = useState(1);
  const [errorMessage, setErrorMessage] = useState("");
  // Field-level errors for personal info validations
  const [fieldErrors, setFieldErrors] = useState({});
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState(null);
  const pdfRef = useRef(null);
  const [loading, setLoading] = useState(false);

  const [photoDataUrl, setPhotoDataUrl] = useState("");
  const [photoFileName, setPhotoFileName] = useState("");

  // Temporary inputs for stackable fields
  const [currentSkill, setCurrentSkill] = useState("");
  const [currentLanguage, setCurrentLanguage] = useState("");
  // New temporary states for reference: name and contact
  const [currentReferenceName, setCurrentReferenceName] = useState("");
  const [currentReferenceContact, setCurrentReferenceContact] = useState("");

  // For the modal that shows the AI vs. existing data
  const [showOptimizeModal, setShowOptimizeModal] = useState(false);
  // Store the AI-optimized data from Gemini
  const [aiResume, setAiResume] = useState(null);
  // A copy that the user can edit on the right side
  const [editableAiResume, setEditableAiResume] = useState(null);

  const [pdfSaved, setPdfSaved] = useState(false);
  const [saveConfirmation, setSaveConfirmation] = useState("");
  const [savingPDF, setSavingPDF] = useState(false);

  useEffect(() => {
    if (aiResume) {
      // When we get new AI data, make a copy for editing
      setEditableAiResume(structuredClone(aiResume));
      // or use JSON.parse(JSON.stringify(aiResume)) if needed
    }
  }, [aiResume]);

  const templateImages = {
    template2: temp2,
    template3: temp3,
    template4: temp4,
    template5: temp5,
    template6: temp6,
    template7: temp7,
  };

  // Updated state with separate fields for phone, email, address and stackable fields.
  // Note: additionalContent.references will now be an array of objects { name, contact }.
  const [resume, setResume] = useState({
    // Step 1: Personal Information
    name: "",
    phone: "",
    email: "",
    address: "",
    linkedIn: "",
    photo: "",
    // Step 2: Work Experience (multiple entries)
    workExperience: [
      { jobTitle: "", company: "", startDate: "", endDate: "", responsibilities: "" },
    ],
    // Step 3: Education (multiple entries)
    education: [{ school: "", degree: "", graduationYear: "" }],
    // Step 4: Skills & Summary
    skills: [], // array of skills (max 5)
    summary: "",
    // Step 5: Additional Content (optional stackable fields)
    additionalContent: {
      languages: [],
      references: [], // now an array of objects { name, contact }
    },
    // Step 6: Template Selection
    template: "template2",
    // Step 7: AI Optimization
    optimized: false,
  });

  // Handler for file input change
  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPhotoFileName(file.name);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoDataUrl(reader.result);
        // Optionally update resume with the photo data URL:
        setResume((prev) => ({ ...prev, photo: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCancelPhoto = () => {
    setPhotoDataUrl("");
    setPhotoFileName("");
    // Also clear file input if needed (if using ref)
  };

  // ------------------------
  // Validate current step using Yup (example for Step 1)
  const validateCurrentStep = async () => {
    if (step === 1) {
      try {
        await personalInfoSchema.validate(
          {
            name: resume.name,
            phone: resume.phone,
            email: resume.email,
            address: resume.address,
            // linkedIn: resume.linkedIn,
          },
          { abortEarly: false }
        );
        setFieldErrors({});
        return true;
      } catch (err) {
        const errors = {};
        err.inner.forEach((error) => {
          errors[error.path] = error.message;
        });
        setFieldErrors(errors);
        return false;
      }
    }
    // For other steps, you might use your existing logic.
    return true;
  };

  // ------------------------
  // Navigation Handlers
  // ------------------------
  const nextStep = async () => {
    const valid = await validateCurrentStep();
    if (valid) {
      setErrorMessage("");
      setStep((prev) => Math.min(prev + 1, 8));
    } else {
      setErrorMessage("Some fields are invalid. Please fix the errors.");
    }
  };

  const prevStep = () => {
    setErrorMessage("");
    setFieldErrors({});
    setStep((prev) => Math.max(prev - 1, 1));
  };

  // ------------------------
  // Reordering Functions for Work Experience / Education
  // ------------------------
  const moveWorkExpUp = (index) => {
    if (index === 0) return;
    const newWorkExp = [...resume.workExperience];
    [newWorkExp[index - 1], newWorkExp[index]] = [newWorkExp[index], newWorkExp[index - 1]];
    setResume({ ...resume, workExperience: newWorkExp });
  };

  const moveWorkExpDown = (index) => {
    if (index === resume.workExperience.length - 1) return;
    const newWorkExp = [...resume.workExperience];
    [newWorkExp[index + 1], newWorkExp[index]] = [newWorkExp[index], newWorkExp[index + 1]];
    setResume({ ...resume, workExperience: newWorkExp });
  };

  const moveEduUp = (index) => {
    if (index === 0) return;
    const newEdu = [...resume.education];
    [newEdu[index - 1], newEdu[index]] = [newEdu[index], newEdu[index - 1]];
    setResume({ ...resume, education: newEdu });
  };

  const moveEduDown = (index) => {
    if (index === resume.education.length - 1) return;
    const newEdu = [...resume.education];
    [newEdu[index + 1], newEdu[index]] = [newEdu[index], newEdu[index + 1]];
    setResume({ ...resume, education: newEdu });
  };



  const generateSuggestions = async () => {
    setLoading(true);
    setErrorMessage("");

    const prompt = `
      Given the following resume details:
      Name: ${resume.name}
      Work Experience: ${JSON.stringify(resume.workExperience)}
      Education: ${JSON.stringify(resume.education)}
      Additional Content: ${JSON.stringify(resume.additionalContent)}
      
      Please output a valid JSON object with exactly two keys:
        "summary" - a concise, professional summary for the candidate.
        "skills" - an array of up to 5 key skills.
      Do not include any markdown or code block formatting in your output.
      Following is a sample response:
      {
        "summary": "A highly skilled professional with a background in software engineering and project management.",
        "skills": ["JavaScript", "React", "Node.js", "Agile Methodologies", "Project Management"]
      }
    `;
    console.log("New Gemini Prompt:", prompt);

    // Initialize Gemini API
    const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    try {
      const result = await model.generateContent(prompt);
      console.log("Full Gemini Result:", JSON.stringify(result, null, 2));

      // Access text from result.response.candidates[0].content.parts[0].text
      let responseText =
        result.response?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      responseText = responseText.trim();

      if (!responseText) {
        throw new Error("Gemini returned an empty text field.");
      }

      // In case the response is wrapped in triple backticks, remove them.
      if (responseText.startsWith("```")) {
        responseText = responseText.replace(/```json|```/g, "").trim();
      }
      console.log("Cleaned Gemini Response:", responseText);

      const geminiOutput = JSON.parse(responseText);

      // Update resume state with Gemini output
      setResume((prev) => ({
        ...prev,
        summary: geminiOutput.summary || prev.summary,
        skills: geminiOutput.skills || prev.skills,
      }));
    } catch (error) {
      console.error("Error generating suggestions:", error);
      setErrorMessage("Failed to generate suggestions. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Dummy AI optimization for Step 7
  const optimizeResume = async () => {
    setLoading(true);
    setErrorMessage("");

    // Optimized prompt instructing Gemini to rework the entire resume.
    const prompt = `
      You are an expert resume optimizer.
      Given the following resume details:
      - Name: ${resume.name}
      - Work Experience: ${JSON.stringify(resume.workExperience.map(exp => ({
        ...exp,
        // Combine start and end dates for the prompt
        duration: `${exp.startDate} - ${exp.endDate}`,
      })))}
      - Education: ${JSON.stringify(resume.education)}
      - Additional Content: ${JSON.stringify(resume.additionalContent)}
      - Current Summary: ${resume.summary}
      - Current Skills: ${JSON.stringify(resume.skills)}
      
      Please optimize and update this resume.
      Return a valid JSON object with exactly four keys:
        "summary": A concise, professional summary that highlights the candidate's strengths and achievements.
        "skills": An array of up to 5 refined skills.
        "workExperience": An array of optimized work experience entries, ensuring the most recent experience is at the top.Include 5 responsibilities for each job.
        "education": An array of optimized education entries.convert Degrees to extended format.EX: BSc IT to BSc in Information Technology.
      
      Do not include any markdown or extra text.
      Example output:
      {
        "summary": "A highly skilled professional with expertise in software development and project management.",
        "skills": ["JavaScript", "React", "Node.js", "Agile", "Leadership"],
        "workExperience": [
      {
        "jobTitle": "Senior Software Engineer",
        "company": "Google",
        "duration": "2018 - Present",
        "responsibilities": [
          "Led a team of engineers to build innovative products.",
          "Developed scalable applications.",
          "Managed project budgets.",
          "Mentored new hires.",
          "Improved code quality."
        ]
      },
      {
        "jobTitle": "Software Engineer",
        "company": "Facebook",
        "duration": "2015 - 2018",
        "responsibilities": [
          "Developed scalable applications.",
          "Collaborated on cross-functional projects.",
          "Wrote unit tests.",
          "Optimized performance.",
          "Participated in design discussions."
        ]
      }
    ],
        "education": [
          { "school": "Stanford University", "degree": "Computer Science", "graduationYear": "2015" },
          { "school": "Harvard Business School", "degree": "MBA", "graduationYear": "2018" }
        ]
      }
    `;
    console.log("Optimized Gemini Prompt:", prompt);

    // Initialize Gemini API
    const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    try {
      const result = await model.generateContent(prompt);
      console.log("Full Gemini Result:", JSON.stringify(result, null, 2));

      // Access the response text from result.response.candidates[0].content.parts[0].text
      let responseText =
        result.response?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      responseText = responseText.trim();

      if (!responseText) {
        throw new Error("Gemini returned an empty text field.");
      }

      // In case the response is wrapped in triple backticks, remove them.
      if (responseText.startsWith("```")) {
        responseText = responseText.replace(/```json|```/g, "").trim();
      }
      console.log("Cleaned Gemini Response:", responseText);

      const geminiOutput = JSON.parse(responseText);

      // Update the resume state with the optimized values from Gemini
      // setResume((prev) => ({
      //   ...prev,
      //   summary: geminiOutput.summary || prev.summary,
      //   skills: geminiOutput.skills || prev.skills,
      //   workExperience: geminiOutput.workExperience || prev.workExperience,
      //   education: geminiOutput.education || prev.education,
      // }));
      setAiResume(geminiOutput);
      setShowOptimizeModal(true);
    } catch (error) {
      console.error("Error optimizing resume:", error);
      setErrorMessage("Failed to optimize resume. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Re-Optimize calls optimizeResume again
  const handleReOptimize = async () => {
    setShowOptimizeModal(false);
    await optimizeResume();
  };

  // Update: merges AI data into main resume, closes modal, goes to next step
  const handleUpdateAiResume = () => {
    // When updating from AI data, we need to split the duration back into start and end dates
    const processedWorkExperience = editableAiResume.workExperience.map(exp => {
      // If the AI returns a combined duration field, split it
      if (exp.duration && !exp.startDate && !exp.endDate) {
        const [startDate, endDate] = exp.duration.split(' - ');
        return {
          ...exp,
          startDate: startDate || '',
          endDate: endDate || '',
        };
      }
      return exp;
    });

    setResume((prev) => ({
      ...prev,
      summary: editableAiResume.summary || prev.summary,
      skills: editableAiResume.skills || prev.skills,
      workExperience: processedWorkExperience || prev.workExperience,
      education: editableAiResume.education || prev.education,
    }));
    setShowOptimizeModal(false);
    setStep(8);
  };

  // ------------------------
  // PDF Creation with Fixed Section Heights & Section Breaks
  // ------------------------
  const createPDFDocument = () => {
    let doc;
    switch (resume.template) {
      case "template2":
        doc = generateTemplate2PDF(resume);
        break;
      case "template3":
        doc = generateTemplate3PDF(resume);
        break;
      case "template4":
        doc = generateTemplate4PDF(resume);
        break;
      case "template5":
        doc = generateTemplate5PDF(resume);
        break;
      case "template6":
        doc = generateTemplate6PDF(resume);
        break;
      case "template7":
        doc = generateTemplate7PDF(resume);
        break;
      // add more cases as needed
      default:
        doc = generateTemplate2PDF(resume);
    }
    return doc;
  };

  // ------------------------
  // PDF Preview and Export
  // ------------------------
  const generatePDFPreview = () => {
    const doc = createPDFDocument();
    const blobUrl = doc.output("bloburl");
    setPdfPreviewUrl(blobUrl);
  };


  // Download the PDF locally
  const downloadPDF = () => {
    const doc = createPDFDocument();
    doc.save("resume.pdf");
  };

  // ------------------------
  // Save PDF to Firebase (with confirmation and "already saved" check)
  // ------------------------
  const savePDFToFirebase = async () => {
    // If already saved, do not save again.
    if (pdfSaved) {
      setSaveConfirmation("PDF is already saved.");
      setTimeout(() => setSaveConfirmation(""), 5000);
      return;
    }

    setSavingPDF(true); // Set loading state to true when starting the save operation
    
    const doc = createPDFDocument();
    const pdfBlob = doc.output("blob");

    const user = auth.currentUser;
    if (!user) {
      console.error("User is not logged in");
      setSavingPDF(false); // Reset loading state if user is not logged in
      return;
    }
    const uid = user.uid;
    const fileName = `resumes/${uid}/resume_${Date.now()}.pdf`;
    const storageInstance = getStorage();
    const storageRef = ref(storageInstance, fileName);

    try {
      await uploadBytes(storageRef, pdfBlob);
      const downloadURL = await getDownloadURL(storageRef);
      console.log("PDF saved to Firebase. Download URL:", downloadURL);
      setPdfSaved(true);
      setSaveConfirmation("PDF saved successfully!");
      setTimeout(() => setSaveConfirmation(""), 5000);
    } catch (error) {
      console.error("Error saving PDF to Firebase:", error);
      setSaveConfirmation("Error saving PDF. Please try again.");
      setTimeout(() => setSaveConfirmation(""), 5000);
    } finally {
      setSavingPDF(false); // Reset loading state when operation completes (success or failure)
    }
  };


  useEffect(() => {
    if (step === 8) {
      generatePDFPreview();
    }
  }, [step]);

  // ------------------------
  // Render Steps
  // ------------------------
  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="font-pregular">
            <h3 className="text-xl text-primary font-pextralight mb-4">Step 1: Personal Information</h3>
            <label className="block font-plight mb-1">Full Name</label>
            <input
              type="text"
              placeholder="John Doe"
              className="input input-bordered w-full mb-3 border p-1"
              value={resume.name}
              onChange={(e) => setResume({ ...resume, name: e.target.value })}
            />
            {fieldErrors.name && <div className="text-red-500 text-sm mb-2">{fieldErrors.name}</div>}
            <label className="block font-plight mb-1">Phone Number</label>
            <input
              type="text"
              placeholder="+1 123-456-7890"
              className="input input-bordered w-full mb-3 border p-1"
              value={resume.phone}
              onChange={(e) => setResume({ ...resume, phone: e.target.value })}
            />
            {fieldErrors.phone && <div className="text-red-500 text-sm mb-2">{fieldErrors.phone}</div>}
            <label className="block font-plight mb-1">Email</label>
            <input
              type="email"
              placeholder="email@example.com"
              className="input input-bordered w-full mb-3 border p-1"
              value={resume.email}
              onChange={(e) => setResume({ ...resume, email: e.target.value })}
            />
            {fieldErrors.email && <div className="text-red-500 text-sm mb-2">{fieldErrors.email}</div>}
            <label className="block font-plight mb-1">Address</label>
            <input
              type="text"
              placeholder="123 Main St, City, State, ZIP"
              className="input input-bordered w-full mb-3 border p-1"
              value={resume.address}
              onChange={(e) => setResume({ ...resume, address: e.target.value })}
            />
            {fieldErrors.address && <div className="text-red-500 text-sm mb-2">{fieldErrors.address}</div>}
            <label className="block font-plight mb-1">LinkedIn URL</label>
            <input
              type="text"
              placeholder="https://www.linkedin.com/in/username"
              className="input input-bordered w-full mb-3 border p-1"
              value={resume.linkedIn}
              onChange={(e) => setResume({ ...resume, linkedIn: e.target.value })}
            />
            {fieldErrors.linkedIn && <div className="text-red-500 text-sm mb-2">{fieldErrors.linkedIn}</div>}
            <label className="block font-plight mb-1">Profile Picture (optional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="bg-primary text-white p-2 items-center rounded-full text-sm hover:text-tertiary cursor-pointer"
            />
            {photoFileName && (
              <p className="mt-2 text-sm text-gray-700">Selected file: {photoFileName}</p>
            )}
            {photoDataUrl && (
              <div className="mb-3">
                <p className="text-sm text-gray-600">Preview:</p>
                <img
                  src={photoDataUrl}
                  alt="Profile Preview"
                  className="w-24 h-24 object-cover rounded-full"
                />
                <button
                  onClick={handleCancelPhoto}
                  className="mt-2 px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        );
      case 2:
        return (
          <div>
            <h3 className="text-xl text-primary font-pextralight mb-1">Step 2: Work Experience</h3>
            <p className="text-sm text-gray-600 mb-5">
              Please keep your <strong>latest experience at the top</strong>.
            </p>
            {resume.workExperience.map((exp, index) => (
              <div key={index} className="mb-4 border p-2 rounded-xl">
                <label className="block font-plight mb-1">Job Title</label>
                <input
                  type="text"
                  placeholder="Software Engineer"
                  className="input input-bordered w-full mb-3 border p-1"
                  value={exp.jobTitle}
                  onChange={(e) => {
                    const newWorkExp = [...resume.workExperience];
                    newWorkExp[index].jobTitle = e.target.value;
                    setResume({ ...resume, workExperience: newWorkExp });
                  }}
                />
                <label className="block font-plight mb-1">Company</label>
                <input
                  type="text"
                  placeholder="Company Name"
                  className="input input-bordered w-full mb-3 border p-1"
                  value={exp.company}
                  onChange={(e) => {
                    const newWorkExp = [...resume.workExperience];
                    newWorkExp[index].company = e.target.value;
                    setResume({ ...resume, workExperience: newWorkExp });
                  }}
                />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-plight mb-1">Start Date</label>
                    <input
                      type="text"
                      placeholder="e.g., Jan 2020"
                      className="input input-bordered w-full mb-3 border p-1"
                      value={exp.startDate}
                      onChange={(e) => {
                        const newWorkExp = [...resume.workExperience];
                        newWorkExp[index].startDate = e.target.value;
                        setResume({ ...resume, workExperience: newWorkExp });
                      }}
                    />
                  </div>
                  <div>
                    <label className="block font-plight mb-1">End Date</label>
                    <input
                      type="text"
                      placeholder="e.g., Present or Dec 2023"
                      className="input input-bordered w-full mb-3 border p-1"
                      value={exp.endDate}
                      onChange={(e) => {
                        const newWorkExp = [...resume.workExperience];
                        newWorkExp[index].endDate = e.target.value;
                        setResume({ ...resume, workExperience: newWorkExp });
                      }}
                    />
                  </div>
                </div>
                <label className="block font-plight mb-1">Responsibilities</label>
                <textarea
                  placeholder="List your responsibilities"
                  className="textarea textarea-bordered w-full mb-3 border p-1"
                  value={exp.responsibilities}
                  onChange={(e) => {
                    const newWorkExp = [...resume.workExperience];
                    newWorkExp[index].responsibilities = e.target.value;
                    setResume({ ...resume, workExperience: newWorkExp });
                  }}
                />
                <div className="flex items-center space-x-2 mt-2 justify-between">
                  <div className="flex items-center space-x-2">
                    {index > 0 && (
                      <button className="bg-primary text-white p-2 items-center rounded-full text-sm hover:text-tertiary cursor-pointer" onClick={() => moveWorkExpUp(index)}>
                        <ArrowUp className="w-4 h-4" />
                      </button>
                    )}
                    {index < resume.workExperience.length - 1 && (
                      <button className="bg-primary text-white p-2 items-center rounded-full text-sm hover:text-tertiary cursor-pointer" onClick={() => moveWorkExpDown(index)}>
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  {resume.workExperience.length > 1 && (
                    <button
                      className="text-sm text-red-500 cursor-pointer px-2"
                      onClick={() => {
                        const newWorkExp = resume.workExperience.filter((_, i) => i !== index);
                        setResume({ ...resume, workExperience: newWorkExp });
                      }}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
            <button
              className="btn btn-secondary btn-sm flex gap-1 bg-primary text-white p-2 items-center rounded-3xl px-3 pr-4 text-sm hover:text-tertiary cursor-pointer"
              onClick={() =>
                setResume({
                  ...resume,
                  workExperience: [
                    ...resume.workExperience,
                    { jobTitle: "", company: "", startDate: "", endDate: "", responsibilities: "" },
                  ],
                })
              }
            >
              <Plus className="w-4 h-4" />
              Work Experience
            </button>
          </div>
        );
      case 3:
        return (
          <div>
            <h3 className="text-xl text-primary font-pextralight mb-1">Step 3: Education</h3>
            <p className="text-sm text-gray-600 mb-5">
              Please keep your <strong>latest education at the top</strong>.
            </p>
            {resume.education.map((edu, index) => (
              <div key={index} className="mb-4 border p-2 rounded">
                <label className="block font-plight mb-1">School</label>
                <input
                  type="text"
                  placeholder="School Name"
                  className="input input-bordered w-full mb-3 border p-1"
                  value={edu.school}
                  onChange={(e) => {
                    const newEdu = [...resume.education];
                    newEdu[index].school = e.target.value;
                    setResume({ ...resume, education: newEdu });
                  }}
                />
                <label className="block font-plight mb-1">Degree</label>
                <input
                  type="text"
                  placeholder="Degree"
                  className="input input-bordered w-full mb-3 border p-1"
                  value={edu.degree}
                  onChange={(e) => {
                    const newEdu = [...resume.education];
                    newEdu[index].degree = e.target.value;
                    setResume({ ...resume, education: newEdu });
                  }}
                />
                <label className="block font-plight mb-1">Year of Graduation</label>
                <input
                  type="text"
                  placeholder="e.g., 2023"
                  className="input input-bordered w-full mb-3 border p-1"
                  value={edu.graduationYear}
                  onChange={(e) => {
                    const newEdu = [...resume.education];
                    newEdu[index].graduationYear = e.target.value;
                    setResume({ ...resume, education: newEdu });
                  }}
                />
                <div className="flex items-center justify-between space-x-2 mt-2">
                  <div className="flex items-center space-x-2">
                    {index > 0 && (
                      <button className="bg-primary text-white p-2 items-center rounded-full text-sm hover:text-tertiary cursor-pointer" onClick={() => moveEduUp(index)}>
                        <ArrowUp className="w-4 h-4" />
                      </button>
                    )}
                    {index < resume.education.length - 1 && (
                      <button className="bg-primary text-white p-2 items-center rounded-full text-sm hover:text-tertiary cursor-pointer" onClick={() => moveEduDown(index)}>
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  {resume.education.length > 1 && (
                    <button
                      className="text-sm text-red-500 cursor-pointer px-2"
                      onClick={() => {
                        const newEdu = resume.education.filter((_, i) => i !== index);
                        setResume({ ...resume, education: newEdu });
                      }}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
            <button
              className="btn btn-secondary btn-sm flex gap-1 bg-primary text-white p-2 items-center rounded-3xl px-3 pr-4 text-sm hover:text-tertiary cursor-pointer"
              onClick={() =>
                setResume({
                  ...resume,
                  education: [
                    ...resume.education,
                    { school: "", degree: "", graduationYear: "" },
                  ],
                })
              }
            >
              <Plus className="w-4 h-4" />
              Education
            </button>
          </div>
        );
      case 4:
        return (
          <div>
            <h3 className="text-xl text-primary font-pextralight mb-5">Step 4: Skills & Summary</h3>
            <label className="block font-plight mb-1">Add Skill (max 5)</label>
            <div className="flex mb-3">
              <input
                type="text"
                placeholder="e.g., JavaScript"
                className="input input-bordered w-full border p-1"
                value={currentSkill}
                onChange={(e) => setCurrentSkill(e.target.value)}
              />
              <button
                className="btn btn-secondary ml-2 bg-primary text-white p-2 rounded"
                onClick={() => {
                  if (currentSkill.trim() && resume.skills.length < 5) {
                    setResume({ ...resume, skills: [...resume.skills, currentSkill.trim()] });
                    setCurrentSkill("");
                  }
                }}
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
            {resume.skills.length > 0 && (
              <ul className="mb-4">
                {resume.skills.map((skill, i) => (
                  <li key={i} className="flex items-center justify-between">
                    <span className="bg-secondary m-1 px-1.5 rounded">{skill}</span>
                    <button
                      className="text-sm text-red-500 cursor-pointer px-2"
                      onClick={() => {
                        const newSkills = resume.skills.filter((_, index) => index !== i);
                        setResume({ ...resume, skills: newSkills });
                      }}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <label className="block font-plight mb-1">Professional Summary</label>
            <textarea
              placeholder="A brief summary about yourself..."
              className="textarea textarea-bordered w-full mb-3 border p-1"
              value={resume.summary}
              onChange={(e) => setResume({ ...resume, summary: e.target.value })}
            />
            <button
              className="bg-gradient-to-r from-primary to-tertiary text-white flex p-2 rounded-3xl px-4 hover:opacity-90 transition duration-300"
              onClick={generateSuggestions}
            >
              <Sparkles className="w-5 h-5 mr-2 text-white" />
              Generate AI Suggestions
            </button>

          </div>
        );
      case 5:
        return (
          <div>
            <h3 className="text-xl text-primary font-pextralight mb-5">Step 5: Additional Content</h3>
            <label className="block font-plight mb-1">Add Language</label>
            <div className="flex mb-3">
              <input
                type="text"
                placeholder="e.g., English"
                className="input input-bordered w-full border p-1"
                value={currentLanguage}
                onChange={(e) => setCurrentLanguage(e.target.value)}
              />
              <button
                className="btn btn-secondary ml-2 bg-primary text-white p-2 rounded"
                onClick={() => {
                  if (currentLanguage.trim()) {
                    setResume({
                      ...resume,
                      additionalContent: {
                        ...resume.additionalContent,
                        languages: [...resume.additionalContent.languages, currentLanguage.trim()],
                      },
                    });
                    setCurrentLanguage("");
                  }
                }}
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
            {resume.additionalContent.languages.length > 0 && (
              <ul className="mb-4">
                {resume.additionalContent.languages.map((lang, i) => (
                  <li key={i} className="flex items-center justify-between">
                    <span className="bg-secondary m-1 px-1.5 rounded">{lang}</span>
                    <button
                      className="text-sm text-red-500 cursor-pointer px-2"
                      onClick={() => {
                        const newLang = resume.additionalContent.languages.filter((_, index) => index !== i);
                        setResume({
                          ...resume,
                          additionalContent: { ...resume.additionalContent, languages: newLang },
                        });
                      }}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {/* References: Now two separate inputs per reference; maximum 2 */}
            <label className="block font-plight mb-1">Add Reference (Max 2)</label>
            <div className="flex mb-3 space-x-2">
              <input
                type="text"
                placeholder="Reference Name"
                className="input input-bordered w-full border p-1"
                value={currentReferenceName}
                onChange={(e) => setCurrentReferenceName(e.target.value)}
              />
              <input
                type="text"
                placeholder="Reference Contact"
                className="input input-bordered w-full border p-1"
                value={currentReferenceContact}
                onChange={(e) => setCurrentReferenceContact(e.target.value)}
              />
              <button
                className="btn btn-secondary ml-2 bg-primary text-white p-2 rounded"
                onClick={() => {
                  if (
                    currentReferenceName.trim() &&
                    currentReferenceContact.trim() &&
                    resume.additionalContent.references.length < 2
                  ) {
                    setResume({
                      ...resume,
                      additionalContent: {
                        ...resume.additionalContent,
                        references: [
                          ...resume.additionalContent.references,
                          {
                            name: currentReferenceName.trim(),
                            contact: currentReferenceContact.trim(),
                          },
                        ],
                      },
                    });
                    setCurrentReferenceName("");
                    setCurrentReferenceContact("");
                  }
                }}
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
            {resume.additionalContent.references.length > 0 && (
              <ul className="mb-4">
                {resume.additionalContent.references.map((ref, i) => (
                  <li key={i} className="flex items-center justify-between">
                    <span className="bg-secondary m-1 px-1.5 rounded">
                      {ref.name} - {ref.contact}
                    </span>
                    <button
                      className="text-sm text-red-500 cursor-pointer px-2"
                      onClick={() => {
                        const newRef = resume.additionalContent.references.filter((_, index) => index !== i);
                        setResume({
                          ...resume,
                          additionalContent: { ...resume.additionalContent, references: newRef },
                        });
                      }}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      case 6:
        return (
          <div>
            <h3 className="text-xl text-primary font-pextralight mb-5">Step 6: Template Selection</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {["template2", "template3", "template4", "template5", "template6", "template7"].map((tpl) => (
                <div
                  key={tpl}
                  className={`relative overflow-hidden rounded-2xl shadow-md transition-all duration-300 ${resume.template === tpl ? "border-2 border-primary scale-105" : "border-2 border-gray-300"
                    } cursor-pointer hover:shadow-lg hover:scale-105`}
                  onClick={() => setResume({ ...resume, template: tpl })}
                >
                  <img
                    src={templateImages[tpl]}
                    alt={tpl}
                    className="w-full h-auto rounded-t-2xl"
                  />
                  <p className="text-center text-sm font-pextralight text-primary bg-gray-100 py-2 rounded-b-2xl">
                    {tpl.replace("template", "Template ")}
                  </p>
                </div>
              ))}
            </div>
          </div>

        );
      case 7:
        return (
          <div>
            <h3 className="text-xl text-primary font-pextralight mb-1">Step 7: AI Optimization</h3>
            <p className="text-sm text-gray-600 mb-5">
              Click the button below to optimize your resume using AI-powered suggestions.
            </p>
            <button
              className="bg-gradient-to-r from-primary to-tertiary text-white flex p-2 rounded-3xl px-4 hover:opacity-90 transition duration-300 cursor-pointer"
              onClick={optimizeResume}
            >
              Optimize Resume
            </button>
            {showOptimizeModal && aiResume && editableAiResume && (
              <div className="fixed inset-0 flex items-center justify-center z-50 bg-transparent bg-opacity-10 backdrop-blur-sm">
                <div className="bg-white w-full max-w-5xl p-6 rounded shadow-lg relative max-h-[90vh] overflow-y-auto">
                  <h2 className="text-xl text-primary font-pextralight mb-1">AI-Optimized Resume Comparison</h2>
                  <div className="grid grid-cols-2 gap-6">
                    {/* LEFT: Existing Resume */}
                    <div className="border-r border-gray-300 pr-4">
                      <h3 className="text-lg font-semibold  text-primary mb-2">Current Resume</h3>
                      <div className="mb-4">
                        <p className="font-pextralight text-primary">Summary:</p>
                        <p>{resume.summary || "No summary"}</p>
                      </div>
                      <div className="mb-4">
                        <p className="font-pextralight text-primary">Skills:</p>
                        <ul className="list-disc list-inside">
                          {resume.skills?.length ? (
                            resume.skills.map((skill, i) => <li key={i}>{skill}</li>)
                          ) : (
                            <li>No skills</li>
                          )}
                        </ul>
                      </div>
                      <div className="mb-4">
                        <p className="font-pextralight text-primary">Work Experience:</p>
                        {resume.workExperience.map((exp, i) => (
                          <div key={i} className="mb-2">
                            <p className="font-pextralight text-primary">
                              {exp.jobTitle} at {exp.company} ({exp.startDate} - {exp.endDate})
                            </p>
                            <p>{exp.responsibilities}</p>
                          </div>
                        ))}
                      </div>
                      <div className="mb-4">
                        <p className="font-pextralight text-primary">Education:</p>
                        {resume.education.map((edu, i) => (
                          <div key={i} className="mb-2">
                            <p className="font-pextralight text-primary">
                              {edu.degree} ({edu.graduationYear})
                            </p>
                            <p>{edu.school}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* RIGHT: Editable AI-Optimized Resume */}
                    <div className="pl-4">
                      <h3 className="text-lg font-semibold  text-tertiary mb-2">
                        AI-Optimized
                      </h3>




                      {/* SUMMARY */}
                      <div className="mb-4">
                        <p className="font-pextralight text-primary">Summary:</p>
                        <textarea
                          className="w-full border p-2 rounded"
                          rows={3}
                          value={editableAiResume.summary || ""}
                          onChange={(e) =>
                            setEditableAiResume((prev) => ({
                              ...prev,
                              summary: e.target.value,
                            }))
                          }
                        />
                      </div>

                      {/* SKILLS */}
                      <div className="mb-4">
                        <p className="font-pextralight text-primary">Skills:</p>
                        {editableAiResume.skills?.length ? (
                          editableAiResume.skills.map((skill, i) => (
                            <div key={i} className="flex items-center gap-2 mb-2">
                              <input
                                className="border p-1 rounded w-full"
                                value={skill}
                                onChange={(e) => {
                                  const newSkills = [...editableAiResume.skills];
                                  newSkills[i] = e.target.value;
                                  setEditableAiResume((prev) => ({
                                    ...prev,
                                    skills: newSkills,
                                  }));
                                }}
                              />
                            </div>
                          ))
                        ) : (
                          <p>No skills</p>
                        )}
                      </div>

                      {/* WORK EXPERIENCE */}
                      <div className="mb-4">
                        <p className="font-pextralight text-primary">Work Experience:</p>
                        {editableAiResume.workExperience?.map((exp, i) => (
                          <div key={i} className="border p-2 rounded mb-2">
                            <label className="block text-sm font-pextralight text-primary">
                              Job Title:
                            </label>
                            <input
                              className="border p-1 rounded w-full mb-2"
                              value={exp.jobTitle}
                              onChange={(e) => {
                                const newWork = [...editableAiResume.workExperience];
                                newWork[i].jobTitle = e.target.value;
                                setEditableAiResume((prev) => ({
                                  ...prev,
                                  workExperience: newWork,
                                }));
                              }}
                            />
                            <label className="block text-sm font-pextralight text-primary">
                              Company:
                            </label>
                            <input
                              className="border p-1 rounded w-full mb-2"
                              value={exp.company}
                              onChange={(e) => {
                                const newWork = [...editableAiResume.workExperience];
                                newWork[i].company = e.target.value;
                                setEditableAiResume((prev) => ({
                                  ...prev,
                                  workExperience: newWork,
                                }));
                              }}
                            />
                            <label className="block text-sm font-pextralight text-primary">
                              Duration:
                            </label>
                            <input
                              className="border p-1 rounded w-full mb-2"
                              value={exp.duration}
                              onChange={(e) => {
                                const newWork = [...editableAiResume.workExperience];
                                newWork[i].duration = e.target.value;
                                setEditableAiResume((prev) => ({
                                  ...prev,
                                  workExperience: newWork,
                                }));
                              }}
                            />
                            <label className="block text-sm font-pextralight text-primary">
                              Responsibilities:
                            </label>
                            <textarea
                              className="border p-1 rounded w-full"
                              rows={3}
                              value={Array.isArray(exp.responsibilities) 
                                ? exp.responsibilities.map(resp => resp.endsWith('.') ? resp.slice(0, -1) : resp).join(', ') 
                                : exp.responsibilities}
                              onChange={(e) => {
                                const newWork = [...editableAiResume.workExperience];
                                newWork[i].responsibilities = e.target.value;
                                setEditableAiResume((prev) => ({
                                  ...prev,
                                  workExperience: newWork,
                                }));
                              }}
                            />
                          </div>
                        ))}
                      </div>

                      {/* EDUCATION */}
                      <div className="mb-4">
                        <p className="font-pextralight text-primary">Education:</p>
                        {editableAiResume.education?.map((edu, i) => (
                          <div key={i} className="border p-2 rounded mb-2">
                            <label className="block text-sm font-pextralight text-primary">
                              Degree:
                            </label>
                            <input
                              className="border p-1 rounded w-full mb-2"
                              value={edu.degree}
                              onChange={(e) => {
                                const newEdu = [...editableAiResume.education];
                                newEdu[i].degree = e.target.value;
                                setEditableAiResume((prev) => ({
                                  ...prev,
                                  education: newEdu,
                                }));
                              }}
                            />
                            <label className="block text-sm font-pextralight text-primary">
                              Graduation Year:
                            </label>
                            <input
                              className="border p-1 rounded w-full mb-2"
                              value={edu.graduationYear}
                              onChange={(e) => {
                                const newEdu = [...editableAiResume.education];
                                newEdu[i].graduationYear = e.target.value;
                                setEditableAiResume((prev) => ({
                                  ...prev,
                                  education: newEdu,
                                }));
                              }}
                            />
                            <label className="block text-sm font-pextralight text-primary">
                              School:
                            </label>
                            <input
                              className="border p-1 rounded w-full"
                              value={edu.school}
                              onChange={(e) => {
                                const newEdu = [...editableAiResume.education];
                                newEdu[i].school = e.target.value;
                                setEditableAiResume((prev) => ({
                                  ...prev,
                                  education: newEdu,
                                }));
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Buttons */}
                  <div className="flex justify-end mt-6 space-x-4">
                    <button
                      className="btn btn-outline"
                      onClick={() => setShowOptimizeModal(false)}
                    >
                      Cancel
                    </button>
                    <button
                      className="bg-tertiary text-white flex p-2 rounded-3xl px-4 hover:opacity-90 transition duration-300 cursor-pointer"
                      onClick={handleReOptimize}
                    >
                      Re-Optimize
                    </button>
                    <button
                      className="bg-gradient-to-r from-primary to-tertiary text-white flex p-2 rounded-3xl px-4 hover:opacity-90 transition duration-300 cursor-pointer"
                      onClick={handleUpdateAiResume}
                    >
                      Update
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>
        );
      case 8:
        return (
          <div>
            <h3 className="text-xl text-primary font-plight mb-5 text-center">Your Resume is Ready!</h3>
            <h3 className="text-xl text-primary font-pextralight mb-5">Preview & Export</h3>
            <div className="border p-4 rounded-lg bg-white text-black mb-3">
              <h4 className="text-lg font-bold mb-3">Preview</h4>
              {pdfPreviewUrl ? (
                <iframe
                  ref={pdfRef}
                  src={pdfPreviewUrl}
                  className="w-full h-[800px] border"
                  title="PDF Preview"
                ></iframe>
              ) : (
                <p>Loading preview...</p>
              )}
            </div>
            <div className="flex gap-4 justify-center">
              <button
                className="bg-primary text-white px-3 py-2 rounded-3xl hover:text-tertiary cursor-pointer"
                onClick={downloadPDF}
              >
                Download PDF
              </button>
              <button
                className="bg-tertiary text-white px-3 py-2 rounded-3xl hover:text-primary cursor-pointer"
                onClick={savePDFToFirebase}
                disabled={savingPDF}
              >
                {savingPDF ? "Saving..." : "Save PDF"}
              </button>
            </div>
            {saveConfirmation && (
              <p className="text-center mt-3 text-green-600">{saveConfirmation}</p>
            )}
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen p-6 flex flex-col mt-3">
      <div className="card w-full">
        {/* <h2 className="text-3xl font-bold text-center mb-6">Resume Builder</h2> */}
        {/* Progress Bar */}
        <div className="relative w-full bg-gray-300 h-2 rounded-full mb-6">
          <div
            className="absolute top-0 left-0 h-full bg-primary rounded-full transition-all"
            style={{
              width: `${step / 8 * 100}%`,
            }}
          ></div>
        </div>

        {errorMessage && (
          <div className="text-red-500 text-center bg-red-100 p-2 rounded-lg mb-4">
            {errorMessage}
          </div>
        )}
        {loading && (
          <div className="mb-4 p-4 bg-gradient-to-r from-primary to-tertiary text-white text-center rounded-2xl">
            Loading...
          </div>

        )}
        {renderStep()}
        <div className="flex justify-between mt-8">
          {step > 1 && (
            <button className="btn bg-primary text-white font-pregular px-3 p-2 rounded-3xl hover:text-tertiary cursor-pointer" onClick={prevStep}>
              Back
            </button>
          )}
          {step < 8 && (
            <button className="btn btn-primary ml-auto bg-primary text-white font-pregular px-3 p-2 rounded-3xl hover:text-tertiary cursor-pointer" onClick={nextStep}>
              Next
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResumeBuilder;
