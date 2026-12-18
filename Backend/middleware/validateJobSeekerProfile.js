const DEFAULT_PHONE_CODE = "+92";
const DEFAULT_COUNTRY = "Pakistan";
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const isRecord = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const stringField = (value, label, defaultValue = "") => {
  if (value === undefined) return { value: defaultValue };
  if (typeof value !== "string") {
    return { error: `${label} must be a string.` };
  }
  return { value: value.trim() };
};

const isValidDate = (value) => {
  if (!DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

const todayISO = () => new Date().toISOString().slice(0, 10);

const addYears = (date, years) => {
  const [year, month, day] = date.split("-").map(Number);
  const result = new Date(Date.UTC(year + years, month - 1, day));
  return result.toISOString().slice(0, 10);
};

const normalizeEntry = (entry, type, index, today) => {
  const label = `${type} entry ${index + 1}`;
  if (!isRecord(entry)) return { error: `${label} must be an object.` };

  const requiredTextFields =
    type === "Education" ? ["institute", "degree"] : ["company", "title"];
  const entryData = {};

  for (const field of requiredTextFields) {
    const result = stringField(entry[field], `${label} ${field}`);
    if (result.error) return result;
    if (!result.value) return { error: `${label} ${field} is required.` };
    entryData[field] = result.value;
  }

  let description = "";
  if (type === "Experience") {
    const result = stringField(entry.description, `${label} description`);
    if (result.error) return result;
    description = result.value;
    if (description.length > 1000) {
      return { error: `${label} description must not exceed 1000 characters.` };
    }
  }

  const current = entry.current === undefined ? false : entry.current;
  if (typeof current !== "boolean") {
    return { error: `${label} current must be a boolean.` };
  }

  const startDateResult = stringField(entry.startDate, `${label} start date`);
  if (startDateResult.error) return startDateResult;
  const startDate = startDateResult.value;
  if (!startDate) return { error: `${label} start date is required.` };
  if (!isValidDate(startDate)) {
    return { error: `${label} start date must be a valid YYYY-MM-DD date.` };
  }
  if (startDate < "1950-01-01") {
    return { error: `${label} start date cannot be before 1950-01-01.` };
  }
  if (startDate > today) {
    return { error: `${label} start date cannot be in the future.` };
  }

  let endDate = "";
  if (!current) {
    const endDateResult = stringField(entry.endDate, `${label} end date`);
    if (endDateResult.error) return endDateResult;
    endDate = endDateResult.value;
    if (!endDate) return { error: `${label} end date is required.` };
    if (!isValidDate(endDate)) {
      return { error: `${label} end date must be a valid YYYY-MM-DD date.` };
    }
    if (endDate <= startDate) {
      return { error: `${label} end date must be after its start date.` };
    }
    const latestEndDate =
      type === "Education" ? addYears(today, 8) : today;
    if (endDate > latestEndDate) {
      return {
        error:
          type === "Education"
            ? `${label} end date cannot be more than 8 years in the future.`
            : `${label} end date cannot be in the future.`,
      };
    }
  }

  return {
    value: {
      ...entryData,
      startDate,
      endDate,
      startYear: startDate.slice(0, 4),
      endYear: current ? "" : endDate.slice(0, 4),
      current,
      ...(type === "Experience" ? { description } : {}),
    },
  };
};

export function validateJobSeekerProfilePayload(body) {
  if (!isRecord(body)) {
    return { error: "Profile request body must be a JSON object." };
  }

  const fullNameResult = stringField(body.full_name, "Full name");
  if (fullNameResult.error) return fullNameResult;
  if (fullNameResult.value.length < 3) {
    return { error: "Full name must be at least 3 characters." };
  }

  const phoneCodeResult = stringField(
    body.phone_code,
    "Phone code",
    DEFAULT_PHONE_CODE
  );
  if (phoneCodeResult.error) return phoneCodeResult;
  const phoneNumberResult = stringField(body.phone_number, "Phone number");
  if (phoneNumberResult.error) return phoneNumberResult;
  if (
    phoneNumberResult.value &&
    (phoneCodeResult.value === "+92"
      ? !/^0?3\d{2}[-\s]?\d{7}$/.test(phoneNumberResult.value)
      : !/^\d{6,14}$/.test(
          phoneNumberResult.value.replace(/[\s-]/g, "")
        ))
  ) {
    return { error: "Phone number is invalid for the selected phone code." };
  }

  const countryResult = stringField(
    body.country,
    "Country",
    DEFAULT_COUNTRY
  );
  if (countryResult.error) return countryResult;
  if (!countryResult.value) return { error: "Country is required." };

  const cityResult = stringField(body.city, "City");
  if (cityResult.error) return cityResult;
  const legacyLocationResult =
    body.city === undefined ? stringField(body.location, "Location") : null;
  if (legacyLocationResult?.error) return legacyLocationResult;
  const city = body.city === undefined ? legacyLocationResult.value : cityResult.value;

  const addressResult = stringField(body.address, "Address");
  if (addressResult.error) return addressResult;
  if (addressResult.value.length > 250) {
    return { error: "Address must not exceed 250 characters." };
  }

  const targetRoleResult = stringField(body.target_role, "Target role");
  if (targetRoleResult.error) return targetRoleResult;
  if (targetRoleResult.value.length > 80) {
    return { error: "Target role must not exceed 80 characters." };
  }

  const bioResult = stringField(body.bio, "Bio");
  if (bioResult.error) return bioResult;
  if (bioResult.value.length > 500) {
    return { error: "Bio must not exceed 500 characters." };
  }

  const photoResult = stringField(body.photo, "Photo");
  if (photoResult.error) return photoResult;

  const isFresher = body.is_fresher === undefined ? false : body.is_fresher;
  if (typeof isFresher !== "boolean") {
    return { error: "is_fresher must be a boolean." };
  }

  if (!Array.isArray(body.education)) {
    return { error: "At least one education entry is required." };
  }
  if (body.education.length === 0) {
    return { error: "At least one education entry is required." };
  }
  if (body.education.length > 5) {
    return { error: "You can provide no more than 5 education entries." };
  }

  const today = todayISO();
  const education = [];
  for (let index = 0; index < body.education.length; index += 1) {
    const result = normalizeEntry(body.education[index], "Education", index, today);
    if (result.error) return result;
    education.push(result.value);
  }

  let experience = [];
  if (!isFresher) {
    if (body.experience !== undefined && !Array.isArray(body.experience)) {
      return { error: "Experience must be an array." };
    }
    const submittedExperience = body.experience || [];
    if (submittedExperience.length > 5) {
      return { error: "You can provide no more than 5 experience entries." };
    }
    for (let index = 0; index < submittedExperience.length; index += 1) {
      const result = normalizeEntry(
        submittedExperience[index],
        "Experience",
        index,
        today
      );
      if (result.error) return result;
      experience.push(result.value);
    }
  }

  return {
    value: {
      full_name: fullNameResult.value,
      phone_code: phoneCodeResult.value,
      phone_number: phoneNumberResult.value,
      country: countryResult.value,
      city,
      location: city,
      address: addressResult.value,
      target_role: targetRoleResult.value,
      bio: bioResult.value,
      photo: photoResult.value,
      is_fresher: isFresher,
      education,
      experience,
    },
  };
}

export default function validateJobSeekerProfile(req, res, next) {
  const result = validateJobSeekerProfilePayload(req.body);
  if (result.error) return res.status(400).json({ message: result.error });
  req.jobSeekerProfileData = result.value;
  return next();
}
