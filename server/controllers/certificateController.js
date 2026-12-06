
const createRecordController = require("./recordControllerFactory");

module.exports = createRecordController({
    table: "certificates",
    titleField: "certificate_title",
    fields: [
        "certificate_title",
        "issuing_organization",
        "certificate_number",
        "issue_date",
        "expiry_date",
        "description",
        "certificate_image",
        "certificate_file",
        "display_order",
        "is_published"
    ],
    dateFields: ["issue_date", "expiry_date"],
    searchFields: [
        "certificate_title",
        "issuing_organization",
        "certificate_number",
        "description"
    ],
    sortField: "issue_date",
    validateRecord(data) {
        if (
            data.issue_date &&
            data.expiry_date &&
            data.expiry_date < data.issue_date
        ) {
            return "Expiry date cannot be earlier than issue date";
        }

        return null;
    }
});
