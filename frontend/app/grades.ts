export const grades = [
  {
    id: 0,
    name: "No DR",
    longName: "No apparent diabetic retinopathy",
    description:
      "No diabetic-retinopathy changes are identified in the grading framework for the reviewed image.",
    signs: "The framework describes no apparent retinopathy findings in the examined retinal photograph.",
    context:
      "A qualified eye-care professional should interpret the image alongside the complete eye examination and the person's screening history.",
  },
  {
    id: 1,
    name: "Mild",
    longName: "Mild non-proliferative diabetic retinopathy",
    description: "The earliest non-proliferative stage in the five-grade framework.",
    signs:
      "Commonly described findings include microaneurysms. This summary is educational and does not identify lesions in an uploaded image.",
    context:
      "Discuss the screening result and an appropriate follow-up interval with a qualified eye-care professional; do not use this label alone to set care.",
  },
  {
    id: 2,
    name: "Moderate",
    longName: "Moderate non-proliferative diabetic retinopathy",
    description:
      "Changes extend beyond the mild stage but do not meet the severe non-proliferative criteria in the grading framework.",
    signs:
      "Descriptions may include more than microaneurysms, such as retinal haemorrhages, exudates or cotton-wool spots.",
    context:
      "A qualified eye-care professional should review the complete retinal findings and determine the appropriate next step.",
  },
  {
    id: 3,
    name: "Severe",
    longName: "Severe non-proliferative diabetic retinopathy",
    description:
      "A more advanced non-proliferative stage, classified using defined retinal findings and the absence of proliferative signs.",
    signs:
      "Clinical descriptions use the 4-2-1 rule, which considers extensive haemorrhages, venous beading and intraretinal microvascular abnormalities.",
    context:
      "Prompt professional assessment is important. Follow-up and management decisions belong to the treating eye-care team.",
  },
  {
    id: 4,
    name: "Proliferative",
    longName: "Proliferative diabetic retinopathy",
    description:
      "The proliferative stage of the five-grade framework, associated with abnormal new retinal blood-vessel growth.",
    signs:
      "Clinical descriptions include neovascularisation and may include preretinal or vitreous haemorrhage.",
    context:
      "The finding requires assessment by an appropriate eye-care professional. This interface cannot determine diagnosis, urgency or treatment.",
  },
];
