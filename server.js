const express = require('express');
const port = 8888;
const app = express();
app.use(express.static("public"));
app.use(express.urlencoded());
const multer = require('multer');  // this is for the vedio upload and image
const path = require('path');     //path for the where should you upload the vedeo
const fs = require('fs');
const database = require("./config/database"); //database connection
const register = require("./model/register");  //registration form ke liye hai
const Package = require("./model/addPackage");  //this is for the addpackage schema
app.use('/uploads', express.static('uploads'));

app.set("view engine", "ejs");

// Storage configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/videos/'); // store in uploads/videos folder
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname)); // unique filename
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100 MB max
  fileFilter: function (req, file, cb) {
    const filetypes = /mp4|avi|mkv|mov/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    if (extname) {
      return cb(null, true);
    } else {
      cb("Error: Only video files are allowed!");
    }
  }
});

app.get('/', (req, res) => {
  res.render("home");
})
app.get('/logout', (req, res) => {
  res.redirect('/'); // assuming your home page route is '/'
});

app.get('/', (req, res) => {
  res.render("users/dashboard");
})
app.get("/register", (req, res) => {
  res.render("users/register");
});
app.get("/login", (req, res) => {
  res.render("users/login");
});
app.get("/viewPackage", (req, res) => {
  res.render("admin/viewPackage");
});



// this is for the register part 
app.post("/register", async (req, res) => {
  try {
    const data = {
      fullname: req.body.name,
      email: req.body.email,
      mobile: req.body.mobile,
      password: req.body.password,
      cpassword: req.body.cpassword,
    };


    const exstemail = await register.findOne({ email: data.email });
    if (exstemail) {
      return res.send("Email already taken...");
    }

    // this cheak the mobile number is taken or not    
    const exstmobile = await register.findOne({ mobile: data.mobile });
    if (exstmobile) {
      return res.send("Phone number is already taken...");
    }

    //  Check if password matches confirm password
    if (data.password !== data.cpassword) {
      return res.send("Passwords do not match!");
    }

    //  Create new user (don’t store cpassword)
    await register.create({
      fullname: data.fullname,
      email: data.email,
      mobile: data.mobile,
      password: data.password,
    });
    console.log("data inserted successully...");
    // Redirect to home page after success
    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.status(500).send("Something went wrong!");
  }
});



//this part is related the login portion

app.post('/login', async (req, res) => {
  const admin = {
    email: "thakur@gmail.com",
    password: "12345"
  }

  const customer = {
    email: req.body.email,
    password: req.body.password
  }

  // Admin login
  if (customer.email === admin.email && customer.password === admin.password) {
    return res.render('admin/dashboard');
  }

  // Customer login
  const ruser = await register.findOne({ email: customer.email });

  if (!ruser) {
    return res.send("Email not matched....");
  }

  if (ruser.password !== customer.password) {
    return res.send("Password not matched");
  }

  // Make sure allPackages is declared here BEFORE using
  const allPackages = await Package.find({});

  // Render user dashboard with packages
  return res.render('users/dashboard', { data: allPackages });
});


// this is for the add package    
app.get('/admin/dashboard/addP', (req, res) => {
  res.render('admin/dashboard', { page: 'addP' })
})




// Route to add package
app.post('/addPackage', upload.single('video'), (req, res) => {
  if (!req.file) {
    return res.status(400).send("Please upload a video file");
  }

  Package.create({
    packageName: req.body.packagename,
    packageType: req.body.packagetype,
    packageLocation: req.body.location,
    packagePrice: req.body.price,
    video: '/uploads/videos/' + req.file.filename, // save video path
    packageDescription: req.body.description
  })
    .then(() => {
      console.log("Data inserted successfully...");
      res.redirect('/admin/dashboard/addP');
    })
    .catch(err => {
      console.error("Error adding package:", err);
      res.status(500).send("Something went wrong!");
    });
});

// this is for the viewpackage for the admin which has been uploaded by the admin

app.get("/admin/dashboard/viewp", async (req, res) => {
  try {
    const data = await Package.find();
    res.render("admin/dashboard", { page: "viewp", data });
  } catch (err) {
    res.status(500).send("Error fetching packages: " + err);
  }
});


//this is for fatching the data on the user dashboard 
//  User Dashboard - View All Packages
app.get('/users/dashboard', async (req, res) => {
  try {
    const allPackages = await Package.find({}); // fetch all packages
    console.log(allPackages); // add this line to see what it returns
    res.render('users/dashboard', { data: allPackages });
  } catch (err) {
    console.error(err);
    res.render('users/dashboard', { data: [] });
  }
});







//this is for the editp
app.get('/admin/dashboard/editP/:id', async (req, res) => {
  try {
    const pkg = await Package.findById(req.params.id);
    if (!pkg) return res.send("Package not found");
    res.render('admin/editPackage', { page: 'editP', pkg });
  } catch (err) {
    res.status(500).send("Error: " + err);
  }
});

// This route updates the package in the database:

app.post("/admin/dashboard/editP/:id", upload.single("video"), async (req, res) => {
  const updatedData = {
    packageName: req.body.packagename,
    packageType: req.body.packagetype,
    packageLocation: req.body.location,
    packagePrice: req.body.price,
    packageDescription: req.body.description
  };

  if (req.file) {
    updatedData.video = "/uploads/videos/" + req.file.filename;
  }

  await Package.findByIdAndUpdate(req.params.id, updatedData);
  res.redirect("/admin/dashboard/viewp");
});


//this is for the delete routes in the database

app.post("/admin/dashboard/deleteP/:id", async (req, res) => {
  try {
    const pkg = await Package.findById(req.params.id);
    if (!pkg) return res.status(404).send("Package not found");

    // Delete video file if exists
    if (pkg.video) {
      const videoPath = path.join(__dirname, pkg.video); // full path
      fs.unlink(videoPath, (err) => {
        if (err) console.log("Video file not found or could not be deleted:", err);
      });
    }

    // Delete package from DB
    await Package.findByIdAndDelete(req.params.id);

    res.redirect("/admin/dashboard/viewp");
  } catch (err) {
    console.log(err);
    res.status(500).send("Error deleting package");
  }
});


//this is for the viewUser parts

// app.get('/admin/dashboard/viewuser',(req,res)=>{
//     res.render('admin/dashboard',{page: 'viewuser'})
// })

app.get("/admin/dashboard/viewuser", async (req, res) => {
  try {
    const user = await register.find();
    res.render("admin/dashboard", { page: "viewuser", user });
  } catch (err) {
    res.status(500).send("Error fetching packages: " + err);
  }
});



// this is for the deltet the register user by the admin

// Delete user by ID
app.get("/admin/deleteuser/:id", async (req, res) => {
  try {
    const userId = req.params.id;
    await register.findByIdAndDelete(userId);
    res.redirect("/admin/dashboard/viewuser");
  } catch (err) {
    res.status(500).send("Error deleting user: " + err);
  }
});



// this part is related to edit the user 

// Show edit user form
app.get("/admin/editUser/:id", async (req, res) => {
  try {
    const user = await register.findById(req.params.id); // fetch user by ID
    if (!user) return res.status(404).send("User not found");

    res.render("admin/editUser", { user }); // send user to EJS
  } catch (err) {
    res.status(500).send("Error fetching user: " + err);
  }
});


// Update user
app.post("/admin/editUser/:id", async (req, res) => {
  try {
    const userId = req.params.id;
    const { fullname, email, mobile, password } = req.body;

    // Prepare update object
    const updateData = { fullname, email, mobile };

    // Update password only if a new one is entered
    if (password && password.trim() !== "") {
      updateData.password = password; // plain text
    }

    // Update the user in database
    const updatedUser = await register.findByIdAndUpdate(userId, updateData, { new: true });
    if (!updatedUser) return res.status(404).send("User not found");

    res.redirect("/admin/dashboard/viewuser"); // redirect to users list
  } catch (err) {
    res.status(500).send("Error updating user: " + err);
  }
});













app.listen(port, () => {
  console.log("server started at " + port);
})