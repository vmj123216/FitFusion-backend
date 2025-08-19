const express = require('express');
const router = express.Router();
const { RegisterUser, LoginUser, validateUserStat, UserData, UserWorkout, logoutToken } = require('./controller/UserController')
const { updateUser, GetUserById, EditUserByAdmin, getAllUser, viewUser, DeleteUser } = require("./controller/adminController")
const { verifyToken, adminAuth } = require('./middleware/auth')


router.get('/userData', verifyToken, UserData)

router.post('/registration', RegisterUser)
router.post('/login', LoginUser)
router.post('/logout', logoutToken)
router.post('/validateUserStats', verifyToken, validateUserStat)
router.put('/updateUsers', verifyToken, updateUser)
router.post('/UserWorkout', verifyToken, UserWorkout);


router.get('/admin/getUser', verifyToken, adminAuth, getAllUser);
router.get('/admin/:id', verifyToken, adminAuth, GetUserById);
router.put('/admin/EditUser/:id', verifyToken, adminAuth, EditUserByAdmin);
router.post('/admin/removeUser/:id', verifyToken, adminAuth, DeleteUser);
router.get('/admin/viewUser/:id', verifyToken, adminAuth, viewUser);

module.exports = router;
