/**
 * LCA ETA-9035E Field Registry
 *
 * Maps every JSON key to a descriptor that tells the filler:
 *   - type       : how to interact with the DOM element
 *   - strategies : ordered list of selector strategies to try
 *   - section    : which form page this field lives on
 *
 * Types:
 *   "radio"        - click a radio button whose label matches the value
 *   "checkbox"     - click a checkbox (value "/On" = check, else uncheck)
 *   "text"         - type into an <input type="text"> or similar
 *   "date"         - type a date string (MM/DD/YYYY) into a date input
 *   "select"       - choose from a <select> dropdown
 *   "typeahead"    - type, wait for suggestion list, pick matching item
 *   "skip"         - intentionally not filled (signature fields, etc.)
 *
 * Selector strategies (tried in order):
 *   { by: "label",    value: "...text..." }   - find input whose <label> contains this text
 *   { by: "id",       value: "..." }           - document.getElementById
 *   { by: "name",     value: "..." }           - input[name="..."]
 *   { by: "css",      value: "..." }           - querySelector
 *   { by: "aria",     value: "..." }           - [aria-label*="..."]
 *   { by: "placeholder", value: "..." }        - input[placeholder*="..."]
 */

const FIELD_REGISTRY = {

  // ─── SECTION A ───────────────────────────────────────────────────────────
  "A.1": {
    section: "A",
    type: "radio",
    description: "Type of visa classification",
    strategies: [
      { by: "label", value: "Indicate the type of visa classification" },
      { by: "name", value: "visaClassification" },
      { by: "css", value: "input[type='radio'][value*='H-1B']" }
    ]
  },

  // ─── SECTION B ───────────────────────────────────────────────────────────
  "B.1": {
    section: "B",
    type: "text",
    description: "Job title",
    strategies: [
      { by: "label", value: "Job Title" },
      { by: "name", value: "jobTitle" },
      { by: "css", value: "#job-title" },
      { by: "aria", value: "Job Title" }
    ]
  },
  "B.2": {
    section: "B",
    type: "typeahead",
    description: "SOC code",
    strategies: [
      { by: "label", value: "SOC Code" },
      { by: "label", value: "Occupational Code" },
      { by: "name", value: "socCode" },
      { by: "css", value: "#soc-code" }
    ]
  },
  "B.3": {
    section: "B",
    type: "typeahead",
    description: "SOC title / occupation title",
    strategies: [
      { by: "label", value: "SOC Title" },
      { by: "label", value: "Occupational Title" },
      { by: "name", value: "socTitle" },
      { by: "css", value: "#soc-title" }
    ]
  },
  "B.4": {
    section: "B",
    type: "radio",
    description: "Full-time position",
    strategies: [
      { by: "label", value: "Full Time Position" },
      { by: "name", value: "fullTimePosition" },
      { by: "css", value: "input[name='fullTimePosition']" }
    ]
  },
  "B.5": {
    section: "B",
    type: "date",
    description: "Begin date of employment",
    strategies: [
      { by: "label", value: "Begin Date" },
      { by: "label", value: "Employment Begin" },
      { by: "name", value: "beginDate" },
      { by: "css", value: "#begin-date" }
    ]
  },
  "B.6": {
    section: "B",
    type: "date",
    description: "End date of employment",
    strategies: [
      { by: "label", value: "End Date" },
      { by: "label", value: "Employment End" },
      { by: "name", value: "endDate" },
      { by: "css", value: "#end-date" }
    ]
  },
  "B.7": {
    section: "B",
    type: "text",
    description: "Total workers requested",
    strategies: [
      { by: "label", value: "Total Workers" },
      { by: "name", value: "totalWorkers" },
      { by: "css", value: "#total-workers" }
    ]
  },
  "B.7a": {
    section: "B",
    type: "text",
    description: "Workers from this employer",
    strategies: [
      { by: "label", value: "Workers from this employer" },
      { by: "name", value: "workersThisEmployer" },
      { by: "css", value: "#workers-this-employer" }
    ]
  },
  "B.7b": {
    section: "B",
    type: "text",
    description: "New workers",
    strategies: [
      { by: "label", value: "New Worker" },
      { by: "name", value: "newWorkers" },
      { by: "css", value: "#new-workers" }
    ]
  },
  "B.7c": {
    section: "B",
    type: "text",
    description: "Continued employment",
    strategies: [
      { by: "label", value: "Continued Employment" },
      { by: "name", value: "continuedEmployment" },
      { by: "css", value: "#continued-employment" }
    ]
  },
  "B.7d": {
    section: "B",
    type: "text",
    description: "Change previous employer",
    strategies: [
      { by: "label", value: "Change Previous Employer" },
      { by: "name", value: "changePreviousEmployer" },
      { by: "css", value: "#change-prev-employer" }
    ]
  },
  "B.7e": {
    section: "B",
    type: "text",
    description: "New concurrent employment",
    strategies: [
      { by: "label", value: "New Concurrent" },
      { by: "name", value: "newConcurrent" },
      { by: "css", value: "#new-concurrent" }
    ]
  },
  "B.7f": {
    section: "B",
    type: "text",
    description: "Change in employer",
    strategies: [
      { by: "label", value: "Change in Employer" },
      { by: "name", value: "changeEmployer" },
      { by: "css", value: "#change-employer" }
    ]
  },

  // ─── SECTION C ───────────────────────────────────────────────────────────
  "C.1": {
    section: "C",
    type: "text",
    description: "Employer legal business name",
    strategies: [
      { by: "label", value: "Legal Business Name" },
      { by: "label", value: "Employer Name" },
      { by: "name", value: "employerName" },
      { by: "css", value: "#employer-name" }
    ]
  },
  "C.2": {
    section: "C",
    type: "text",
    description: "Trade name / DBA",
    strategies: [
      { by: "label", value: "Trade Name" },
      { by: "label", value: "DBA" },
      { by: "name", value: "tradeName" },
      { by: "css", value: "#trade-name" }
    ]
  },
  "C.3": {
    section: "C",
    type: "text",
    description: "Employer address line 1",
    strategies: [
      { by: "label", value: "Address 1" },
      { by: "label", value: "Street Address" },
      { by: "name", value: "employerAddress1" },
      { by: "css", value: "#employer-address1" }
    ]
  },
  "C.4": {
    section: "C",
    type: "text",
    description: "Employer address line 2",
    strategies: [
      { by: "label", value: "Address 2" },
      { by: "name", value: "employerAddress2" },
      { by: "css", value: "#employer-address2" }
    ]
  },
  "C.5": {
    section: "C",
    type: "text",
    description: "Employer city",
    strategies: [
      { by: "label", value: "City" },
      { by: "name", value: "employerCity" },
      { by: "css", value: "#employer-city" }
    ]
  },
  "C.6": {
    section: "C",
    type: "select",
    description: "Employer state",
    strategies: [
      { by: "label", value: "State" },
      { by: "name", value: "employerState" },
      { by: "css", value: "#employer-state" }
    ]
  },
  "C.7": {
    section: "C",
    type: "text",
    description: "Employer postal code",
    strategies: [
      { by: "label", value: "Postal Code" },
      { by: "label", value: "Zip" },
      { by: "name", value: "employerPostalCode" },
      { by: "css", value: "#employer-postal" }
    ]
  },
  "C.8": {
    section: "C",
    type: "select",
    description: "Employer country",
    strategies: [
      { by: "label", value: "Country" },
      { by: "name", value: "employerCountry" },
      { by: "css", value: "#employer-country" }
    ]
  },
  "C.9": {
    section: "C",
    type: "text",
    description: "Employer province",
    strategies: [
      { by: "label", value: "Province" },
      { by: "name", value: "employerProvince" },
      { by: "css", value: "#employer-province" }
    ]
  },
  "C.10": {
    section: "C",
    type: "text",
    description: "Employer phone number",
    strategies: [
      { by: "label", value: "Phone" },
      { by: "name", value: "employerPhone" },
      { by: "css", value: "#employer-phone" }
    ]
  },
  "C.11": {
    section: "C",
    type: "text",
    description: "Employer phone extension",
    strategies: [
      { by: "label", value: "Phone Ext" },
      { by: "name", value: "employerPhoneExt" },
      { by: "css", value: "#employer-phone-ext" }
    ]
  },
  "C.12": {
    section: "C",
    type: "text",
    description: "FEIN",
    strategies: [
      { by: "label", value: "FEIN" },
      { by: "label", value: "Federal Employer Identification" },
      { by: "name", value: "fein" },
      { by: "css", value: "#fein" }
    ]
  },
  "C.13": {
    section: "C",
    type: "text",
    description: "NAICS code",
    strategies: [
      { by: "label", value: "NAICS" },
      { by: "name", value: "naicsCode" },
      { by: "css", value: "#naics-code" }
    ]
  },

  // ─── SECTION D ───────────────────────────────────────────────────────────
  "D.1": {
    section: "D",
    type: "text",
    description: "Contact last name",
    strategies: [
      { by: "label", value: "Last Name" },
      { by: "name", value: "contactLastName" },
      { by: "css", value: "#contact-last-name" }
    ]
  },
  "D.2": {
    section: "D",
    type: "text",
    description: "Contact first name",
    strategies: [
      { by: "label", value: "First Name" },
      { by: "name", value: "contactFirstName" },
      { by: "css", value: "#contact-first-name" }
    ]
  },
  "D.3": {
    section: "D",
    type: "text",
    description: "Contact middle name",
    strategies: [
      { by: "label", value: "Middle Name" },
      { by: "name", value: "contactMiddleName" },
      { by: "css", value: "#contact-middle-name" }
    ]
  },
  "D.4": {
    section: "D",
    type: "text",
    description: "Contact job title",
    strategies: [
      { by: "label", value: "Job Title" },
      { by: "name", value: "contactJobTitle" },
      { by: "css", value: "#contact-job-title" }
    ]
  },
  "D.5": {
    section: "D",
    type: "text",
    description: "Contact address line 1",
    strategies: [
      { by: "label", value: "Address 1" },
      { by: "name", value: "contactAddress1" },
      { by: "css", value: "#contact-address1" }
    ]
  },
  "D.6": {
    section: "D",
    type: "text",
    description: "Contact address line 2",
    strategies: [
      { by: "label", value: "Address 2" },
      { by: "name", value: "contactAddress2" },
      { by: "css", value: "#contact-address2" }
    ]
  },
  "D.7": {
    section: "D",
    type: "text",
    description: "Contact city",
    strategies: [
      { by: "label", value: "City" },
      { by: "name", value: "contactCity" },
      { by: "css", value: "#contact-city" }
    ]
  },
  "D.8": {
    section: "D",
    type: "select",
    description: "Contact state",
    strategies: [
      { by: "label", value: "State" },
      { by: "name", value: "contactState" },
      { by: "css", value: "#contact-state" }
    ]
  },
  "D.9": {
    section: "D",
    type: "text",
    description: "Contact postal code",
    strategies: [
      { by: "label", value: "Postal Code" },
      { by: "name", value: "contactPostalCode" },
      { by: "css", value: "#contact-postal" }
    ]
  },
  "D.10": {
    section: "D",
    type: "select",
    description: "Contact country",
    strategies: [
      { by: "label", value: "Country" },
      { by: "name", value: "contactCountry" },
      { by: "css", value: "#contact-country" }
    ]
  },
  "D.11": {
    section: "D",
    type: "text",
    description: "Contact province",
    strategies: [
      { by: "label", value: "Province" },
      { by: "name", value: "contactProvince" },
      { by: "css", value: "#contact-province" }
    ]
  },
  "D.12": {
    section: "D",
    type: "text",
    description: "Contact phone",
    strategies: [
      { by: "label", value: "Phone" },
      { by: "name", value: "contactPhone" },
      { by: "css", value: "#contact-phone" }
    ]
  },
  "D.13": {
    section: "D",
    type: "text",
    description: "Contact phone extension",
    strategies: [
      { by: "label", value: "Ext" },
      { by: "name", value: "contactPhoneExt" },
      { by: "css", value: "#contact-phone-ext" }
    ]
  },
  "D.14": {
    section: "D",
    type: "text",
    description: "Contact email",
    strategies: [
      { by: "label", value: "Email" },
      { by: "name", value: "contactEmail" },
      { by: "css", value: "#contact-email" }
    ]
  },

  // ─── SECTION E ───────────────────────────────────────────────────────────
  "E.1": {
    section: "E",
    type: "radio",
    description: "Is there an attorney or agent?",
    strategies: [
      { by: "label", value: "Attorney or Agent" },
      { by: "name", value: "hasAttorney" },
      { by: "css", value: "input[name='hasAttorney']" }
    ]
  },
  "E.2": {
    section: "E",
    type: "text",
    description: "Attorney last name",
    strategies: [
      { by: "label", value: "Last Name" },
      { by: "name", value: "attorneyLastName" },
      { by: "css", value: "#attorney-last-name" }
    ]
  },
  "E.3": {
    section: "E",
    type: "text",
    description: "Attorney first name",
    strategies: [
      { by: "label", value: "First Name" },
      { by: "name", value: "attorneyFirstName" },
      { by: "css", value: "#attorney-first-name" }
    ]
  },
  "E.4": {
    section: "E",
    type: "text",
    description: "Attorney middle name",
    strategies: [
      { by: "label", value: "Middle Name" },
      { by: "name", value: "attorneyMiddleName" },
      { by: "css", value: "#attorney-middle-name" }
    ]
  },
  "E.5": {
    section: "E",
    type: "text",
    description: "Attorney address line 1",
    strategies: [
      { by: "label", value: "Address 1" },
      { by: "name", value: "attorneyAddress1" },
      { by: "css", value: "#attorney-address1" }
    ]
  },
  "E.6": {
    section: "E",
    type: "text",
    description: "Attorney address line 2",
    strategies: [
      { by: "label", value: "Address 2" },
      { by: "name", value: "attorneyAddress2" },
      { by: "css", value: "#attorney-address2" }
    ]
  },
  "E.7": {
    section: "E",
    type: "text",
    description: "Attorney city",
    strategies: [
      { by: "label", value: "City" },
      { by: "name", value: "attorneyCity" },
      { by: "css", value: "#attorney-city" }
    ]
  },
  "E.8": {
    section: "E",
    type: "select",
    description: "Attorney state",
    strategies: [
      { by: "label", value: "State" },
      { by: "name", value: "attorneyState" },
      { by: "css", value: "#attorney-state" }
    ]
  },
  "E.9": {
    section: "E",
    type: "text",
    description: "Attorney postal code",
    strategies: [
      { by: "label", value: "Postal Code" },
      { by: "name", value: "attorneyPostalCode" },
      { by: "css", value: "#attorney-postal" }
    ]
  },
  "E.10": {
    section: "E",
    type: "select",
    description: "Attorney country",
    strategies: [
      { by: "label", value: "Country" },
      { by: "name", value: "attorneyCountry" },
      { by: "css", value: "#attorney-country" }
    ]
  },
  "E.11": {
    section: "E",
    type: "text",
    description: "Attorney province",
    strategies: [
      { by: "label", value: "Province" },
      { by: "name", value: "attorneyProvince" },
      { by: "css", value: "#attorney-province" }
    ]
  },
  "E.12": {
    section: "E",
    type: "text",
    description: "Attorney phone",
    strategies: [
      { by: "label", value: "Phone" },
      { by: "name", value: "attorneyPhone" },
      { by: "css", value: "#attorney-phone" }
    ]
  },
  "E.13": {
    section: "E",
    type: "text",
    description: "Attorney phone extension",
    strategies: [
      { by: "label", value: "Ext" },
      { by: "name", value: "attorneyPhoneExt" },
      { by: "css", value: "#attorney-phone-ext" }
    ]
  },
  "E.14": {
    section: "E",
    type: "text",
    description: "Attorney email",
    strategies: [
      { by: "label", value: "Email" },
      { by: "name", value: "attorneyEmail" },
      { by: "css", value: "#attorney-email" }
    ]
  },
  "E.15": {
    section: "E",
    type: "text",
    description: "Law firm / organization name",
    strategies: [
      { by: "label", value: "Law Firm" },
      { by: "label", value: "Organization Name" },
      { by: "name", value: "lawFirmName" },
      { by: "css", value: "#law-firm-name" }
    ]
  },
  "E.16": {
    section: "E",
    type: "text",
    description: "Attorney FEIN",
    strategies: [
      { by: "label", value: "FEIN" },
      { by: "name", value: "attorneyFein" },
      { by: "css", value: "#attorney-fein" }
    ]
  },
  "E.17": {
    section: "E",
    type: "text",
    description: "Attorney bar number",
    strategies: [
      { by: "label", value: "Bar Number" },
      { by: "label", value: "Attorney Bar" },
      { by: "name", value: "barNumber" },
      { by: "css", value: "#bar-number" }
    ]
  },
  "E.18": {
    section: "E",
    type: "select",
    description: "State of bar admission",
    strategies: [
      { by: "label", value: "State of Bar" },
      { by: "label", value: "Bar Admission State" },
      { by: "name", value: "barState" },
      { by: "css", value: "#bar-state" }
    ]
  },
  "E.19": {
    section: "E",
    type: "text",
    description: "Licensing court",
    strategies: [
      { by: "label", value: "Licensing Court" },
      { by: "label", value: "Supreme Court" },
      { by: "name", value: "licensingCourt" },
      { by: "css", value: "#licensing-court" }
    ]
  },

  // ─── SECTION F ───────────────────────────────────────────────────────────
  "F.1": {
    section: "F",
    type: "text",
    description: "Number of workers",
    strategies: [
      { by: "label", value: "Number of Workers" },
      { by: "name", value: "numWorkers" },
      { by: "css", value: "#num-workers" }
    ]
  },
  "F.2": {
    section: "F",
    type: "radio",
    description: "Worker is in split/partial employment",
    strategies: [
      { by: "label", value: "Split" },
      { by: "label", value: "Partial" },
      { by: "name", value: "splitEmployment" },
      { by: "css", value: "input[name='splitEmployment']" }
    ]
  },
  "F.3": {
    section: "F",
    type: "text",
    description: "Employer trade name at work location",
    strategies: [
      { by: "label", value: "Trade Name" },
      { by: "name", value: "workLocationTradeName" },
      { by: "css", value: "#work-trade-name" }
    ]
  },
  "F.4": {
    section: "F",
    type: "text",
    description: "Work location address line 1",
    strategies: [
      { by: "label", value: "Address 1" },
      { by: "name", value: "workAddress1" },
      { by: "css", value: "#work-address1" }
    ]
  },
  "F.5": {
    section: "F",
    type: "text",
    description: "Work location address line 2",
    strategies: [
      { by: "label", value: "Address 2" },
      { by: "name", value: "workAddress2" },
      { by: "css", value: "#work-address2" }
    ]
  },
  "F.6": {
    section: "F",
    type: "text",
    description: "Work location city",
    strategies: [
      { by: "label", value: "City" },
      { by: "name", value: "workCity" },
      { by: "css", value: "#work-city" }
    ]
  },
  "F.7": {
    section: "F",
    type: "text",
    description: "Work location county",
    strategies: [
      { by: "label", value: "County" },
      { by: "name", value: "workCounty" },
      { by: "css", value: "#work-county" }
    ]
  },
  "F.8": {
    section: "F",
    type: "select",
    description: "Work location state",
    strategies: [
      { by: "label", value: "State" },
      { by: "name", value: "workState" },
      { by: "css", value: "#work-state" }
    ]
  },
  "F.9": {
    section: "F",
    type: "text",
    description: "Work location postal code",
    strategies: [
      { by: "label", value: "Postal Code" },
      { by: "name", value: "workPostalCode" },
      { by: "css", value: "#work-postal" }
    ]
  },
  "F.10": {
    section: "F",
    type: "text",
    description: "Wage rate from",
    strategies: [
      { by: "label", value: "Wage Rate From" },
      { by: "label", value: "Offered Wage" },
      { by: "name", value: "wageRateFrom" },
      { by: "css", value: "#wage-rate-from" }
    ]
  },
  "F.10a": {
    section: "F",
    type: "select",
    description: "Wage rate unit (per year/hour etc.)",
    strategies: [
      { by: "label", value: "Per" },
      { by: "name", value: "wageRateUnit" },
      { by: "css", value: "#wage-rate-unit" }
    ]
  },
  "F.11": {
    section: "F",
    type: "text",
    description: "Wage rate to",
    strategies: [
      { by: "label", value: "Wage Rate To" },
      { by: "name", value: "wageRateTo" },
      { by: "css", value: "#wage-rate-to" }
    ]
  },
  "F.11a": {
    section: "F",
    type: "select",
    description: "Wage rate to unit",
    strategies: [
      { by: "name", value: "wageRateToUnit" },
      { by: "css", value: "#wage-rate-to-unit" }
    ]
  },
  "F.12": {
    section: "F",
    type: "text",
    description: "Prevailing wage",
    strategies: [
      { by: "label", value: "Prevailing Wage" },
      { by: "name", value: "prevailingWage" },
      { by: "css", value: "#prevailing-wage" }
    ]
  },
  "F.13": {
    section: "F",
    type: "text",
    description: "Prevailing wage year",
    strategies: [
      { by: "label", value: "Prevailing Wage Year" },
      { by: "name", value: "prevWageYear" },
      { by: "css", value: "#prev-wage-year" }
    ]
  },
  "F.14a": {
    section: "F",
    type: "text",
    description: "Prevailing wage OES",
    strategies: [
      { by: "label", value: "OES" },
      { by: "name", value: "prevWageOes" },
      { by: "css", value: "#prev-wage-oes" }
    ]
  },
  "F.14c": {
    section: "F",
    type: "text",
    description: "Prevailing wage SCA",
    strategies: [
      { by: "label", value: "SCA" },
      { by: "name", value: "prevWageSca" },
      { by: "css", value: "#prev-wage-sca" }
    ]
  },
  "F.14d": {
    section: "F",
    type: "text",
    description: "Prevailing wage other source",
    strategies: [
      { by: "label", value: "Other Source" },
      { by: "name", value: "prevWageOther" },
      { by: "css", value: "#prev-wage-other" }
    ]
  },

  // ─── SECTION G ───────────────────────────────────────────────────────────
  "G.1": {
    section: "G",
    type: "radio",
    description: "Employer labor condition statements acknowledgment",
    strategies: [
      { by: "label", value: "acknowledge" },
      { by: "name", value: "laborConditionAck" },
      { by: "css", value: "input[name='laborConditionAck']" }
    ]
  },

  // ─── SECTION H ───────────────────────────────────────────────────────────
  "H.1": {
    section: "H",
    type: "checkbox",
    description: "H-1B additional employer statement 1",
    strategies: [
      { by: "name", value: "h1bStatement1" },
      { by: "css", value: "input[name='h1bStatement1']" },
      { by: "css", value: "#h1b-statement-1" }
    ]
  },
  "H.2": {
    section: "H",
    type: "checkbox",
    description: "H-1B additional employer statement 2",
    strategies: [
      { by: "name", value: "h1bStatement2" },
      { by: "css", value: "input[name='h1bStatement2']" },
      { by: "css", value: "#h1b-statement-2" }
    ]
  },
  "H.3": {
    section: "H",
    type: "skip",
    description: "H-1B dependent — skip if not applicable"
  },
  "H.4": {
    section: "H",
    type: "skip",
    description: "Willful violator — skip if not applicable"
  },

  // ─── SECTION I ───────────────────────────────────────────────────────────
  "I.1": {
    section: "I",
    type: "skip",
    description: "Preparer signature — must be done manually"
  },

  // ─── SECTION J ───────────────────────────────────────────────────────────
  "J.1": {
    section: "J",
    type: "skip",
    description: "Employer signature — must be done manually"
  },
  "J.2": {
    section: "J",
    type: "skip",
    description: "Employer name typed — auto-populated"
  },
  "J.3": {
    section: "J",
    type: "skip",
    description: "Employer title — auto-populated"
  },
  "J.4": {
    section: "J",
    type: "skip",
    description: "Employer date — auto-populated"
  },
  "J.6": {
    section: "J",
    type: "date",
    description: "Date of LCA preparation",
    strategies: [
      { by: "label", value: "Date" },
      { by: "name", value: "lcaDate" },
      { by: "css", value: "#lca-date" }
    ]
  },

  // ─── SECTION K ───────────────────────────────────────────────────────────
  "K.1": {
    section: "K",
    type: "text",
    description: "Preparer last name",
    strategies: [
      { by: "label", value: "Preparer Last Name" },
      { by: "label", value: "Preparer's Last Name" },
      { by: "name", value: "preparerLastName" },
      { by: "css", value: "#preparer-last-name" },
      { by: "css", value: "[id*='preparer'][id*='last']" },
      { by: "css", value: "[name*='preparer'][name*='last' i], [name*='Preparer'][name*='Last']" }
    ]
  },
  "K.2": {
    section: "K",
    type: "text",
    description: "Preparer first name",
    strategies: [
      { by: "label", value: "Preparer First Name" },
      { by: "label", value: "Preparer's First Name" },
      { by: "name", value: "preparerFirstName" },
      { by: "css", value: "#preparer-first-name" },
      { by: "css", value: "[id*='preparer'][id*='first']" },
      { by: "css", value: "[name*='preparer'][name*='first' i]" }
    ]
  },
  "K.3": {
    section: "K",
    type: "text",
    description: "Preparer middle name",
    strategies: [
      { by: "label", value: "Preparer Middle Name" },
      { by: "label", value: "Preparer's Middle Name" },
      { by: "name", value: "preparerMiddleName" },
      { by: "css", value: "#preparer-middle-name" },
      { by: "css", value: "[id*='preparer'][id*='middle']" }
    ]
  },
  "K.4": {
    section: "K",
    type: "text",
    description: "Preparer firm / organization name",
    strategies: [
      { by: "label", value: "Preparer Firm" },
      { by: "label", value: "Preparer's Firm" },
      { by: "label", value: "Firm Name" },
      { by: "label", value: "Organization" },
      { by: "name", value: "preparerFirm" },
      { by: "css", value: "#preparer-firm" },
      { by: "css", value: "[id*='preparer'][id*='firm'], [id*='preparer'][id*='org']" }
    ]
  },
  "K.5": {
    section: "K",
    type: "text",
    description: "Preparer email",
    strategies: [
      { by: "label", value: "Preparer Email" },
      { by: "label", value: "Preparer's Email" },
      { by: "name", value: "preparerEmail" },
      { by: "css", value: "#preparer-email" },
      { by: "css", value: "[id*='preparer'][id*='email'], [name*='preparer'][name*='email' i]" }
    ]
  }
};

// Section ordering for sequential navigation
const SECTION_ORDER = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K"];

// Export for use in content.js (injected via chrome.scripting or concatenation)
if (typeof module !== "undefined" && module.exports) {
  module.exports = { FIELD_REGISTRY, SECTION_ORDER };
}
