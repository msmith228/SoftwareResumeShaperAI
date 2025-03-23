import React, { useState, useEffect } from "react";
import { auth, storage } from "../../firebase"; // adjust path as needed
import { listAll, ref, getDownloadURL, deleteObject } from "firebase/storage";
import { useNavigate } from "react-router-dom";

const ResumeBuilder = ({ setActiveSection }) => {
  const navigate = useNavigate();

  const handleCreateResume = () => {
    setActiveSection("Create New Resume"); // Update section
    navigate("/dashboard"); // Navigate to Dashboard
  };

  // Saved resumes state
  const [savedResumes, setSavedResumes] = useState([]);

  // ------------------------
  // Firebase: Fetch Resumes for the Logged-in User
  // ------------------------
  useEffect(() => {
    const fetchResumes = async () => {
      const user = auth.currentUser;
      if (!user) return;
      const uid = user.uid;
      const resumesRef = ref(storage, `resumes/${uid}/`);
      try {
        const res = await listAll(resumesRef);
        let resumeData = await Promise.all(
          res.items.map(async (itemRef) => {
            const url = await getDownloadURL(itemRef);
            return {
              ref: itemRef,
              url,
              name: itemRef.name,
            };
          })
        );
        // Sort resumeData descending based on a timestamp extracted from the file name.
        resumeData.sort((a, b) => {
          const extractTimestamp = (name) => {
            // Assuming file name format: "resume_TIMESTAMP.pdf"
            const parts = name.split("_");
            if (parts.length > 1) {
              const ts = parts[1].split(".")[0];
              return parseInt(ts, 10);
            }
            return 0;
          };
          return extractTimestamp(b.name) - extractTimestamp(a.name);
        });
        setSavedResumes(resumeData);
      } catch (error) {
        console.error("Error fetching resumes:", error);
      }
    };
    fetchResumes();
  }, [auth.currentUser]);
  

  // ------------------------
  // Delete a Resume from Firebase Storage
  // ------------------------
  const handleDelete = async (itemRef) => {
    try {
      await deleteObject(itemRef);
      setSavedResumes((prev) =>
        prev.filter((resumeItem) => resumeItem.ref.fullPath !== itemRef.fullPath)
      );
    } catch (error) {
      console.error("Error deleting resume:", error);
    }
  };
  return (
    <div className="mt-3">

      <div className="flex flex-row justify-start gap-3">
        <button  onClick={handleCreateResume} className="border border-gray-300 w-fit px-12 py-16 group rounded-md hover:cursor-pointer hover:scale-105 transform transition-transform duration-300 ease-in-out">
          <svg className="w-12 h-12 transition-transform duration-300 ease-in-out group-hover:rotate-90 bg-gray-200 group-hover:bg-primary px-2 py-1 rounded-full" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M11.5 12.5H6.50001C6.35801 12.5 6.23934 12.452 6.14401 12.356C6.04867 12.26 6.00067 12.141 6.00001 11.999C5.99934 11.857 6.04734 11.7383 6.14401 11.643C6.24067 11.5477 6.35934 11.5 6.50001 11.5H11.5V6.50001C11.5 6.35801 11.548 6.23934 11.644 6.14401C11.74 6.04867 11.859 6.00067 12.001 6.00001C12.143 5.99934 12.2617 6.04734 12.357 6.14401C12.4523 6.24067 12.5 6.35934 12.5 6.50001V11.5H17.5C17.642 11.5 17.7607 11.548 17.856 11.644C17.9513 11.74 17.9993 11.859 18 12.001C18.0007 12.143 17.9527 12.2617 17.856 12.357C17.7593 12.4523 17.6407 12.5 17.5 12.5H12.5V17.5C12.5 17.642 12.452 17.7607 12.356 17.856C12.26 17.9513 12.141 17.9993 11.999 18C11.857 18.0007 11.7383 17.9527 11.643 17.856C11.5477 17.7593 11.5 17.6407 11.5 17.5V12.5Z" fill="#EF8747" />
          </svg>
        </button>

        <div className="font-pextralight text-primary max-w-sm">
          <p className="text-lg">Create New Resume</p>
          <p className="text-sm">Build a customized resume for every job application and boost your chances of getting hired faster!</p>
        </div>

      </div>

      <div className="border-t border-gray-300 mt-5">
        <p className="text-lg font-pextralight text-primary mt-5">My Resumes</p>
        {savedResumes.length > 0 ? (
          savedResumes.map((item, index) => (
            <div key={index} className="flex justify-between border p-2 rounded my-2">
              <div className="flex flex-col gap-2">
                <span className="font-semibold">{item.name}</span>
                <div className="w-48 h-48 border">
                  <iframe
                    src={item.url}
                    title={`Preview ${item.name}`}
                    className="w-full h-full"
                    // style={{ filter: "blur(4px)" }}
                  />
                </div>
              </div>
              <div className="flex gap-2 items-end">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                >
                  Download
                </a>
                <button
                  onClick={() => handleDelete(item.ref)}
                  className="text-red-600 hover:text-red-800"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        ) : (
          <p>No resumes saved.</p>
        )}

      </div>


    </div>
  );
};

export default ResumeBuilder;