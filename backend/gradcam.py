import numpy as np
from pytorch_grad_cam import GradCAM
from pytorch_grad_cam.utils.image import show_cam_on_image
from pytorch_grad_cam.utils.model_targets import ClassifierOutputTarget


def attention_mask(model, input_tensor, predicted_class):
    """Return the exact eight-bit mask used by show_cam_on_image, without RGB."""
    with GradCAM(model=model, target_layers=[model.conv_head]) as cam:
        mask = cam(input_tensor=input_tensor,
                   targets=[ClassifierOutputTarget(predicted_class)])[0]
    return np.uint8(255 * mask)


def render_heatmap(rgb_image, mask):
    """Always composite on the current request's image, including on a cache hit."""
    return show_cam_on_image(rgb_image, mask.astype(np.float32) / 255, use_rgb=True)


def generate_gradcam(model, input_tensor, predicted_class, rgb_image):
    return render_heatmap(rgb_image, attention_mask(model, input_tensor, predicted_class))
