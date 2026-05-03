const doctors = require("../data/doctors.json");
const hospitals = require("../data/hospitals.json");

exports.getDoctors = (req, res) => {
  const { query } = req.query;
  if (query) {
    const filtered = doctors.filter((d) =>
      d.name.toLowerCase().includes(query.toLowerCase()) ||
      d.specialty.toLowerCase().includes(query.toLowerCase())
    );
    return res.json(filtered);
  }
  res.json(doctors);
};

exports.getHospitals = (req, res) => {
  const { query } = req.query;
  if (query) {
    const filtered = hospitals.filter((h) =>
      h.name.toLowerCase().includes(query.toLowerCase())
    );
    return res.json(filtered);
  }
  res.json(hospitals);
};
