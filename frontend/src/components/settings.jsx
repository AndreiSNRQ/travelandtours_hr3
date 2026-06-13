import { motion } from "motion/react"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useState, useContext, useRef, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import InputOtp from "@/components/ui/input-otp"
import AuthContext from "../context/AuthProvider";
import axios from "axios";
import { toast } from "sonner"

const AUTH = axios.create({
  baseURL: import.meta.env.VITE_AUTH_BACKEND,
  headers: {
    'X-Requested-With': 'XMLHttpRequest',
    'Content-Type': 'application/json',
  },
  withCredentials: true,
})

export default function Settings() {
    return (
        <motion.div
            className="min-h-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
        >
            <div className="flex flex-col gap-6">
                <Tabs defaultValue="account" className=" gap-6 h-full">
                    <TabsList className="flex flex-row h-fit w-full bg-muted p-2 rounded-none">
                        <TabsTrigger
                            value="account"
                            className="w-full !text-center"
                        >
                            Account
                        </TabsTrigger>
                        <TabsTrigger
                            value="security"
                            className="w-full !text-center"
                        >
                            Security
                        </TabsTrigger>
                    </TabsList>
                    <div className="flex-1">
                        <TabsContent value="account">
                            <Account />
                        </TabsContent>
                        <TabsContent value="security">
                            <Security />
                        </TabsContent>
                    </div>
                </Tabs>
            </div>
        </motion.div>
    )
}

function Account(){
    const {auth, getUser} = useContext(AuthContext);
    const {register, handleSubmit, setError, setFocus, formState: {errors, isSubmitting}} = useForm({
        values: {
            'name': auth?.name || '',
            'email': auth?.email,
        }
    });

    const formSubmit = async (data)=> {
        try {
            const res = await AUTH.put("/api/auth/change-username", data);

            if(res.status == 200){ 
                toast.success("Username updated successfully");
                getUser();
            }
        }catch(e){
            const resp = e?.response;
            if (resp && resp.status === 422) {
                const payload = resp.data;
               
                if (payload.errors) {
                    Object.entries(payload.errors).forEach(([field, msgs]) => {
                        const message = Array.isArray(msgs) ? msgs[0] : msgs;
                        // map server field name to form field key if needed
                        const formField = field === 'name' ? 'name' : field;
                        setError(formField, { type: 'server', message });
                    });
                    // focus first errored field
                    const first = Object.keys(payload.errors)[0];
                    if (first) setFocus(first === 'name' ? 'name' : first);
                    return;
                }

                // fallback message
                if (payload.message) {
                    toast.error(payload.message);
                }
            } else {
                // non-validation error
                toast.error("Failed to update username. Please try again.");
                console.error(e);
            }
        }
    }
    return(
        <Card>
            <CardHeader>
                <CardTitle>Account Information</CardTitle>
                <CardDescription>
                    Update your username and basic account details
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <form onSubmit={handleSubmit(formSubmit)}>
                    <div className="space-y-2 mb-4">
                        <Label htmlFor="username">Username</Label>
                        <Input
                            id="username"
                            placeholder="Enter new username"
                            {...register("name", {
                                required: "Username is required",
                                minLength: {
                                    value: 6,
                                    message: "Username must be at least 6 characters",
                                },
                                value: auth?.name || '',
                            })}
                        />
                        {errors.name && (
                            <p className="text-sm text-destructive">
                                {errors.name.message}
                            </p>
                        )}
                    </div>

                    <div className="flex justify-end">
                        <Button type="submit" disabled={isSubmitting}>
                            Change Username
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    )
}

function Security(){
    const {auth} = useContext(AuthContext);
    const [open, setOpen] = useState(false);
    const [cpDialogOpen, setCpDialogOpen] = useState(false);

    // store payload until OTP is provided
    const [pendingPayload, setPendingPayload] = useState(null);
    const [isSendingOtp, setIsSendingOtp] = useState(false);
    const [isConfirming, setIsConfirming] = useState(false);
    const inputRefs = useRef([]);

    const {register, handleSubmit, watch, getValues, setValue,
        setError, reset, trigger, setFocus, clearErrors,
        control,
        formState: {errors, isSubmitting}} = useForm({
        values: {
            'otp': '',
            'action': 'change_password',
            'email': auth?.email,
            'currentPassword': '',
            'newPassword': '',
            'confirmPassword': '',
            'otp_id': null,
        }
    });
    
    const newPassword = watch("newPassword")

    const handleCPDlgOpen = async () => {
        const vals = getValues();
        
        if(await validateForms()){
            
            await handleSendCode(vals);
        }else{
            setOpen(false);
            setCpDialogOpen(false);
        }
    }
    
    //sendOtps
    const handleSendCode = async(data) => {
        try {
            setIsSendingOtp(true);
            
            const payload = {
                email: data.email,
                action: data.action,
            }

            console.log("Requesting OTP from URL:", AUTH.defaults.baseURL + "/api/auth/change-password/send-code");

            const res = await AUTH.post("/api/auth/change-password/send-code", payload);
            if (res.status == 200) {
                setCpDialogOpen(true);
                toast.success("Code sent to your email");
                setValue('otp_id', res.data.otp_id);
                
                // Focus first OTP input after dialog opens
                setTimeout(() => {
                    const firstInput = document.getElementById('otp-input-0');
                    if (firstInput) firstInput.focus();
                }, 100);
            }
        } catch (error) {
            console.error("Error requesting OTP:", error);
            if(error.status == 500 && error.response?.data?.message){
                toast.error(`Internal Server Error: ${error.response.data.message}`);
            } else if(error.response?.data?.message) {
                toast.error(error.response.data.message);
            } else {
                toast.error("Failed to send code. Please try again.");
            }
        } finally {
            setIsSendingOtp(false);
        }
    }

    const handleConfirmChangePassword = async () => {
        if (!validateForms()) return;
        const code = getValues('otp');
        if (code.length !== 6) return alert("Enter 6-digit code");
        
        setIsConfirming(true);
        try {
            const payload = getValues();

            const res = await AUTH.post("/api/auth/change-password", payload);

            if (res.status == 200) {
                toast.success("Password changed successfully");
                setCpDialogOpen(false);
                setOpen(false);
                reset(); // clear form
            }
        } catch (error) {
            console.log("Error caught:", error);
            // Clear OTP on error
            setValue('otp', '');
            
            if(error.status == 422 && error.response?.data){
                console.log("Error data:", error.response.data);
                const errorData = error.response.data;
                
                if(errorData.error?.currentPassword) {
                    toast.error(`Error changing password: ${errorData.error.currentPassword}`);
                    setError('currentPassword', { type: 'manual', message: 'Invalid Password' });
                    setFocus('currentPassword');
                    setCpDialogOpen(false);
                    setOpen(false);
                } else if(errorData.message) {
                    toast.error(`Error changing password: ${errorData.message}`);
                } else {
                    toast.error("Error changing password. Please try again.");
                }
            } else {
                toast.error("Network error. Please check your connection.");
            }
        } finally {
            setIsConfirming(false);
        }
    }

    useEffect(() => {
      inputRefs.current = inputRefs.current.slice(0, 6);
    }, []);

    const validateForms = async () => {
        const fields = ['email', 'currentPassword', 'newPassword', 'confirmPassword'];
        const isValid = await trigger(fields);
        if (!isValid) {
            const firstErrorKey = Object.keys(errors)[0];
            if (firstErrorKey) setFocus(firstErrorKey);
            return false;
        }
        return true;
    };
    
    return(
        <>
            <Card>
                <CardHeader>
                    <CardTitle>Security</CardTitle>
                    <CardDescription>
                        Change your password to keep your account secure
                    </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                    <form
                        id="change-pass-form"
                        className="space-y-4"
                        //onSubmit={handleSubmit(formSubmitHandler)}
                        onKeyDown={(e) => {
                            // prevent Enter from submitting the form prematurely
                            if (e.key === "Enter") {
                                e.preventDefault();
                            }
                        }}
                    >
                        <input 
                            type="hidden" 
                            {...register("email", {
                            value: getValues("email") || "",
                            required: ()=>{
                                alert("User email not found. Please login again.");
                                return "Email is required";
                            },
                        })} />
                        {/* CURRENT PASSWORD */}
                        <div className="space-y-2">
                            <Label>Current Password *</Label>
                            <Input
                                type="password"
                                {...register("currentPassword", {
                                    required: "Current password is required",
                                })}
                            />
                            {errors.currentPassword && (
                                <p className="text-sm text-destructive">
                                    {errors.currentPassword.message}
                                </p>
                            )}
                        </div>

                        {/* NEW PASSWORD */}
                        <div className="space-y-2">
                            <Label>New Password *</Label>
                            <Input
                                type="password"
                                {...register("newPassword", {
                                    required: "New password is required",
                                    minLength: {
                                        value: 8,
                                        message: "Password must be at least 8 characters",
                                    },
                                })}
                            />
                            {errors.newPassword && (
                                <p className="text-sm text-destructive">
                                    {errors.newPassword.message}
                                </p>
                            )}
                        </div>

                        {/* CONFIRM PASSWORD */}
                        <div className="space-y-2">
                            <Label>Confirm New Password *</Label>
                            <Input
                                type="password"
                                {...register("confirmPassword", {
                                    required: "Please confirm your password",
                                    validate: (value) =>
                                        value === newPassword || "Passwords do not match",
                                })}
                            />
                            {errors.confirmPassword && (
                                <p className="text-sm text-destructive">
                                    {errors.confirmPassword.message}
                                </p>
                            )}
                        </div>

                        <div className="flex justify-end">
                            <Button
                                type="button"
                                variant="destructive"
                                onClick={() => setOpen(true)}
                            >
                                Update Password
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>

            {/* CONFIRMATION DIALOG */}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Are you absolutely sure?</DialogTitle>
                        <DialogDescription>
                            This action cannot be undone. Before proceeding, please make sure you
                            have access to your email as we will send a verification code there.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            disabled={isSendingOtp}
                            onClick={handleCPDlgOpen}
                        >
                            Send Code
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>


            <Dialog open={cpDialogOpen} onOpenChange={setCpDialogOpen}>
                <DialogContent className="max-w-sm! w-sm">
                    <DialogHeader>
                        <DialogTitle>Verify Action</DialogTitle>
                        <DialogDescription>
                            We've sent you a 6-digit code through email. The code will be automatically submitted when complete.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex gap-2 justify-center my-4">
                        <Controller
                            name="otp"
                            control={control}
                            rules={{ required: "Code is required!", length: { value: 6, message: "Code must be 6 digits!" } }}
                            render={({ field }) => (
                                <InputOtp
                                    length={6}
                                    value={field.value}
                                    onChange={(value) => field.onChange(value.replace(/\D/g, "").slice(0,6))}
                                    onComplete={handleConfirmChangePassword}
                                />
                            )}
                        />
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                setCpDialogOpen(false);
                                setPendingPayload(null);
                                reset();
                            }}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            disabled={isConfirming}
                            onClick={handleConfirmChangePassword}
                        >
                            {isConfirming ? 'Verifying...' : 'Confirm change password'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
        
    )
}