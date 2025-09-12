/**
 * Formats a WhatsApp message with patient and reference details
 * for doctors to quickly communicate about patient references.
 * 
 * @param patientName - The name of the patient
 * @param patientId - The patient's unique ID
 * @param provisionalDiagnosis - Initial diagnosis
 * @param admittedDept - Department where patient is currently admitted
 * @param reason - Reason for the reference
 * @param fromUserName - Name of the doctor making the reference
 * @param fromDepartment - Department of the referring doctor
 * @returns Formatted message string ready for WhatsApp
 */
export function formatWhatsAppMessage(
  patientName: string,
  patientId: string,
  provisionalDiagnosis: string,
  admittedDept: string,
  reason: string,
  fromUserName: string,
  fromDepartment: string
): string {
  // Get current date and time in locale format
  const currentDateTime = new Date().toLocaleString();
  
  // Sanitize inputs to remove any problematic characters
  const sanitize = (input: string): string => {
    return input.replace(/[*_~`]/g, ''); // Remove WhatsApp formatting characters
  };
  
  return `🏥 *Medical Reference Alert*

👤 *Patient Details:*
• Name: ${sanitize(patientName)}
• ID: ${sanitize(patientId)}
• Current Department: ${sanitize(admittedDept)}
• Provisional Diagnosis: ${sanitize(provisionalDiagnosis)}

📋 *Reference Details:*
• Reason: ${sanitize(reason)}
• Referred by: Dr. ${sanitize(fromUserName)} (${sanitize(fromDepartment)})
• Time: ${currentDateTime}

Please review and respond as soon as possible.

Thank you! 🙏`;
}

/**
 * Formats a WhatsApp message for contacting the on-call doctor
 * of a department. This is a simpler message focused on getting
 * help rather than sending a full reference.
 * 
 * @param userDoctorName - Name of the doctor making the request
 * @param userDepartment - Department of the requesting doctor
 * @param targetDepartment - Department being contacted
 * @returns Formatted message string ready for WhatsApp
 */
export function formatOnCallMessage(
  userDoctorName: string,
  userDepartment: string,
  targetDepartment: string
): string {
  // Get current date and time in locale format
  const currentDateTime = new Date().toLocaleString();
  
  // Sanitize inputs to remove any problematic characters
  const sanitize = (input: string): string => {
    return input.replace(/[*_~`]/g, ''); // Remove WhatsApp formatting characters
  };
  
  return `Hello, 

I am Dr. ${sanitize(userDoctorName)} from the ${sanitize(userDepartment)} department.

I'm contacting you as the on-call doctor for ${sanitize(targetDepartment)} regarding a patient referral or consultation.

Date/Time: ${currentDateTime}

Please let me know if you're available to discuss.

Thank you,
Dr. ${sanitize(userDoctorName)}`;
}

/**
 * Opens a WhatsApp chat with the specified phone number and pre-filled message.
 * 
 * @param phoneNumber - The recipient's phone number in international format (no + sign)
 * @param message - The message to be pre-filled in the WhatsApp chat
 * @returns True if the window was opened successfully, false otherwise
 */
export function openWhatsApp(phoneNumber: string, message: string): boolean {
  try {
    // Validate phone number
    if (!phoneNumber || phoneNumber.trim() === '') {
      console.error('WhatsApp Error: Phone number is missing or invalid');
      alert('Phone number is missing or invalid. Cannot open WhatsApp.');
      return false;
    }
    
    // Clean phone number (remove spaces, dashes, parentheses, etc.)
    const cleanedPhoneNumber = phoneNumber.replace(/[^0-9+]/g, '');
    
    if (cleanedPhoneNumber.length < 8) {
      console.error('WhatsApp Error: Phone number too short:', cleanedPhoneNumber);
      alert('Phone number appears to be too short. Please check the contact information.');
      return false;
    }
    
    // Make sure phone number is in correct format (remove + sign for wa.me)
    const formattedPhoneNumber = cleanedPhoneNumber.startsWith('+') 
      ? cleanedPhoneNumber.substring(1) 
      : cleanedPhoneNumber;
    
    // Validate message
    if (!message || message.trim() === '') {
      console.error('WhatsApp Error: Message is empty');
      alert('Message content is missing. Cannot open WhatsApp.');
      return false;
    }
    
    // Encode message for URL
    const encodedMessage = encodeURIComponent(message);
    
    // Construct WhatsApp URL
    const whatsappUrl = `https://wa.me/${formattedPhoneNumber}?text=${encodedMessage}`;
    
    console.log('Opening WhatsApp with URL:', whatsappUrl);
    
    // Open in new tab
    const newWindow = window.open(whatsappUrl, '_blank');
    
    if (!newWindow) {
      console.error('WhatsApp Error: Failed to open new window');
      alert('Unable to open WhatsApp. Please check your popup blocker settings.');
      return false;
    }
    
    return true; // Window opened successfully
  } catch (error) {
    console.error('Error opening WhatsApp:', error);
    alert('An error occurred while trying to open WhatsApp.');
    return false;
  }
}
