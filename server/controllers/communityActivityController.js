
const createRecordController = require("./recordControllerFactory");

module.exports = createRecordController({
    table: "community_activities",
    titleField: "activity_title",
    fields: [
        "activity_title",
        "organization",
        "activity_date",
        "location",
        "description",
        "image",
        "display_order",
        "is_published"
    ],
    dateFields: ["activity_date"],
    searchFields: [
        "activity_title",
        "organization",
        "location",
        "description"
    ],
    sortField: "activity_date"
});
